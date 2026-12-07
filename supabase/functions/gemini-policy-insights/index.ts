import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify caller is an authenticated health_professional
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: req.headers.get("Authorization")! } } }
    );

    const { data: { user } } = await userClient.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { data: roleRecord } = await userClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (roleRecord?.role !== "health_professional") {
      return new Response(JSON.stringify({ error: "Forbidden: Clinician role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use Service Role client strictly on server to compute anonymized aggregates
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { county = "Hertfordshire" } = await req.json();

    // Fetch consented profiles in target county (strip all PII)
    const { data: consentedUsers } = await adminClient
      .from("profiles")
      .select("id, primary_substance_focus")
      .eq("county", county)
      .eq("consent_anonymized_research", true);

    const userIds = (consentedUsers || []).map((u) => u.id);

    const { data: checkins } = userIds.length
      ? await adminClient
          .from("recovery_checkins")
          .select("mood_score, craving_level, sleep_quality, risk_flag")
          .in("user_id", userIds)
      : { data: [] };

    const { data: appointments } = userIds.length
      ? await adminClient
          .from("service_appointments")
          .select("service_type, status, barrier_reason")
          .in("user_id", userIds)
      : { data: [] };

    // Build anonymized statistical payload
    const totalUsers = userIds.length;
    const avgCraving =
      checkins && checkins.length
        ? (checkins.reduce((acc, c) => acc + c.craving_level, 0) / checkins.length).toFixed(2)
        : "0.00";

    const barrierCounts: Record<string, number> = {};
    (appointments || [])
      .filter((a) => a.status === "missed" && a.barrier_reason)
      .forEach((a) => {
        barrierCounts[a.barrier_reason] = (barrierCounts[a.barrier_reason] || 0) + 1;
      });

    const anonymizedPayload = {
      county,
      consented_cohort_size: totalUsers,
      total_checkins_analyzed: checkins?.length || 0,
      average_craving_score: avgCraving,
      missed_appointment_barriers: barrierCounts,
      appointment_breakdown: appointments || [],
    };

    // Call Gemini 2.5 Pro for Policy & Commissioning Synthesis
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const prompt = `You are a UK Public Health Epidemiologist & Substance Misuse Commissioning Advisor for ${county} County Council / ICB.
Analyze this anonymized recovery dataset and output valid JSON with keys:
- "executive_summary": string (3 concise sentences)
- "emerging_risk_trends": array of 3 strings
- "service_bottlenecks": array of 3 strings
- "policy_recommendations": array of 3 actionable commissioning interventions

Dataset: ${JSON.stringify(anonymizedPayload)}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${geminiApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    const geminiData = await geminiRes.json();
    const policyJson = JSON.parse(
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
    );

    // Save report to aggregated_regional_insights
    const { data: savedReport } = await adminClient
      .from("aggregated_regional_insights")
      .insert({
        county,
        report_period: "Last 30 Days",
        total_active_users: totalUsers,
        avg_craving_score: parseFloat(avgCraving),
        top_dropout_barriers: barrierCounts,
        ai_policy_summary: policyJson,
      })
      .select()
      .single();

    return new Response(JSON.stringify(savedReport), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
