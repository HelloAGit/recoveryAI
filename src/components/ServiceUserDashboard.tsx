import React, { useState } from "react";
import { supabase } from "../lib/supabase";
import { Sparkles, Calendar, CheckCircle2, AlertCircle } from "lucide-react";

export const ServiceUserDashboard: React.FC<{ userId: string }> = ({ userId }) => {
  const [mood, setMood] = useState(3);
  const [craving, setCraving] = useState(2);
  const [sleep, setSleep] = useState(3);
  const [note, setNote] = useState("");
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isCrisis, setIsCrisis] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setIsCrisis(false);

    // 1. Insert check-in into Supabase
    const { data: checkin, error } = await supabase
      .from("recovery_checkins")
      .insert({
        user_id: userId,
        mood_score: mood,
        craving_level: craving,
        sleep_quality: sleep,
        journal_note: note,
      })
      .select()
      .single();

    if (error || !checkin) {
      setLoading(false);
      return;
    }

    // 2. Invoke Gemini 2.5 Flash Edge Function
    const { data: fnData } = await supabase.functions.invoke("gemini-recovery-companion", {
      body: {
        checkin_id: checkin.id,
        mood_score: mood,
        craving_level: craving,
        sleep_quality: sleep,
        journal_note: note,
      },
    });

    if (fnData) {
      setAiResponse(fnData.response);
      setIsCrisis(Boolean(fnData.risk_flag));
    }

    setNote("");
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">Daily Recovery Check-In</h1>
        <p className="text-slate-600 text-sm mt-1">
          Track how you are feeling today. Your private notes stay encrypted and belong to you.
        </p>

        <form onSubmit={handleCheckInSubmit} className="mt-6 space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl">
              <label className="text-sm font-medium text-slate-700 block">
                Mood Score: <span className="text-teal-700 font-bold">{mood}/5</span>
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={mood}
                onChange={(e) => setMood(Number(e.target.value))}
                className="w-full mt-2 accent-teal-600"
              />
            </div>

            <div className="p-4 bg-slate-50 rounded-xl">
              <label className="text-sm font-medium text-slate-700 block">
                Craving Level: <span className="text-teal-700 font-bold">{craving}/10</span>
              </label>
              <input
                type="range"
                min={0}
                max={10}
                value={craving}
                onChange={(e) => setCraving(Number(e.target.value))}
                className="w-full mt-2 accent-teal-600"
              />
            </div>

            <div className="p-4 bg-slate-50 rounded-xl">
              <label className="text-sm font-medium text-slate-700 block">
                Sleep Quality: <span className="text-teal-700 font-bold">{sleep}/5</span>
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={sleep}
                onChange={(e) => setSleep(Number(e.target.value))}
                className="w-full mt-2 accent-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1">
              Reflections, triggers, or wins today (Optional)
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Walked past the high street after work and felt triggered, but called my peer mentor instead..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-teal-600 hover:bg-teal-700 text-white font-medium px-5 py-2.5 rounded-xl transition disabled:opacity-50"
          >
            {loading ? "Saving & Generating Support..." : "Log Daily Check-In"}
          </button>
        </form>

        {aiResponse && (
          <div
            className={`mt-6 p-5 rounded-xl border ${
              isCrisis
                ? "bg-rose-50 border-rose-300 text-rose-950"
                : "bg-teal-50/70 border-teal-200 text-slate-800"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold mb-1.5">
              {isCrisis ? (
                <>
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                  <span>Immediate Support Recommended</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-teal-600" />
                  <span>Recovery Companion Reflection</span>
                </>
              )}
            </div>
            <p className="text-sm leading-relaxed">{aiResponse}</p>
          </div>
        )}
      </section>
    </div>
  );
};
