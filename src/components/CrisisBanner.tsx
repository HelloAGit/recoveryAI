import React, { useState } from "react";
import { PhoneCall, AlertTriangle, X } from "lucide-react";

export const CrisisBanner: React.FC<{ forceOpen?: boolean }> = ({ forceOpen = false }) => {
  const [open, setOpen] = useState(forceOpen);

  return (
    <>
      <header className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
          <span className="font-semibold tracking-tight text-lg">PathwayCare UK</span>
          <span className="hidden sm:inline text-xs text-slate-400 ml-2">
            Hertfordshire & Buckinghamshire Recovery Network
          </span>
        </div>

        <button
          onClick={() => setOpen(true)}
          className="bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition"
        >
          <PhoneCall className="w-4 h-4" />
          Need Urgent Help?
        </button>
      </header>

      {(open || forceOpen) && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-rose-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertTriangle className="w-6 h-6" />
                <h2 className="text-xl font-bold">Immediate UK Support & Crisis Lines</h2>
              </div>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-slate-600 text-sm mt-2">
              If someone is unresponsive, having difficulty breathing, or at risk of overdose, call{" "}
              <strong className="text-slate-900">999</strong> immediately and administer Naloxone if available.
            </p>

            <ul className="mt-4 space-y-3 text-sm">
              <li className="p-3 bg-rose-50 rounded-lg border border-rose-100">
                <strong className="text-rose-900 block">Emergency Services: 999</strong>
                <span className="text-rose-800">Medical emergencies, suspected overdose, or immediate danger.</span>
              </li>
              <li className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <strong className="text-slate-900 block">NHS 111 (Select Mental Health Option)</strong>
                <span className="text-slate-600">24/7 urgent mental health & withdrawal crisis triage across Herts & Bucks.</span>
              </li>
              <li className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <strong className="text-slate-900 block">Samaritans: 116 123 (Free, 24/7)</strong>
                <span className="text-slate-600">Confidential emotional support whenever you feel overwhelmed.</span>
              </li>
              <li className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <strong className="text-slate-900 block">TALK TO FRANK: 0300 123 6600</strong>
                <span className="text-slate-600">24/7 confidential drug and alcohol advice (or text 82111).</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
};
