import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Deterministic UK Clinical Safety Filter
const CRISIS_PATTERNS = [
  /\boverdos(e|ed|ing)\b/i,
  /\bsuicid(e|al)\b/i,
  /\bkill\s+myself\b/i,
  /\bend\s+my\s+life\b/i,
  /\bself[- ]?harm\b/i,
  /\bcan'?t\s+breathe\b/i,
  /\bwant\s+to\s+die\b/i,
];

const UK_CRISIS_RESPONSE =
  "It sounds like you may be going through an acute crisis right now. Please reach out for immediate human support: Call **999** if you or someone else is in immediate physical danger, call **NHS 111** (select the mental health option), or call **Samaritans free on 116 123** (24/7). You do not have to carry this alone.";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: req.headers.get("Authorization")! } } }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { checkin_id, mood_score, craving_level, sleep_quality, journal_note } = await req.json();

    // 1. Check Deterministic Crisis Guardrail First
    const isCrisis = CRISIS_PATTERNS.some((regex) => regex.test(journal_note || ""));

    if (isCrisis) {
      await supabaseClient
        .from("recovery_checkins")
        .update({ risk_flag: true, ai_support_response: UK_CRISIS_RESPONSE })
        .eq("id", checkin_id)
        .eq("user_id", user.id);

      return new Response(
        JSON.stringify({ risk_flag: true, response: UK_CRISIS_RESPONSE }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Call Google Gemini 2.5 Flash for Empathetic Motivational Interviewing Support
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const systemInstruction = `You are a compassionate, non-judgmental UK Drug and Alcohol Recovery Support Companion. 
Use Motivational Interviewing principles. 
Rules:
- Keep your response concise (under 110 words).
- Never diagnose, prescribe medication, or advise abrupt withdrawal (always note that sudden alcohol or benzodiazepine cessation requires medical supervision).
- Acknowledge their mood (${mood_score}/5), craving intensity (${craving_level}/10), and sleep (${sleep_quality}/5).
- Highlight one strength in showing up to log today, and suggest one practical grounding or harm-reduction action.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              role: "user",
              parts: [{ text: `User journal note: "${journal_note || "No note provided."}"` }],
            },
          ],
          generationConfig: { temperature: 0.4, maxOutputTokens: 250 },
        }),
      }
    );

    const geminiData = await geminiRes.json();
    const aiText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Thank you for checking in today. Consistency matters—consider reaching out to your keyworker or a peer group if cravings feel heavy.";

    // 3. Persist response to Supabase
    await supabaseClient
      .from("recovery_checkins")
      .update({ ai_support_response: aiText, risk_flag: false })
      .eq("id", checkin_id)
      .eq("user_id", user.id);

    return new Response(
      JSON.stringify({ risk_flag: false, response: aiText }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
