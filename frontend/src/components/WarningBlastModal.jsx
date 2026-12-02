// -----------------------------------------------------------------------
// WarningBlastModal.jsx
// WHAT: Admin panel to choose destination site(s), language(s), and
//       compose the alert message before triggering a regional warning.
// -----------------------------------------------------------------------
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Siren, X, Check, AlertTriangle } from "lucide-react";
import { NER_MONITORING_SITES, SUPPORTED_LANGUAGES } from "../data/mockData";

export default function WarningBlastModal({ isOpen, onClose, onSubmit }) {
  const [selectedSiteId, setSelectedSiteId] = useState("");
  const [selectedLanguages, setSelectedLanguages] = useState(["English"]);
  const [message, setMessage] = useState("LANDSLIDE WARNING: Please move to higher ground immediately.");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleLanguage(lang) {
    setSelectedLanguages((current) =>
      current.includes(lang)
        ? current.filter((item) => item !== lang)
        : [...current, lang]
    );
  }

  async function handleSubmit() {
    if (!selectedSiteId) return;
    setIsSubmitting(true);
    await onSubmit({
      site_id: selectedSiteId,
      languages: selectedLanguages,
      message_english: message,
    });
    setIsSubmitting(false);
  }

  function handleReset() {
    setSelectedSiteId("");
    setSelectedLanguages(["English"]);
    setMessage("LANDSLIDE WARNING: Please move to higher ground immediately.");
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative w-full max-w-lg border border-line bg-surface rounded-lg shadow-2xl p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-critical/10">
                  <Siren size={20} className="text-critical" />
                </div>
                <div>
                  <h2 className="text-base font-medium text-heading">Warning Blast</h2>
                  <p className="text-[11px] text-muted">Configure alert recipients</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Site Selection */}
            <div className="mb-5">
              <label className="mb-2 block text-[11px] font-medium uppercase tracking-[0.1em] text-faint">
                Destination Site
              </label>
              <select
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                className="w-full border border-line bg-bg px-3 py-2.5 text-[13px] text-text rounded-md focus:border-accent/50 focus:outline-none [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
              >
                <option value="">Select a monitoring site...</option>
                {NER_MONITORING_SITES.map((site) => (
                  <option key={site.siteId} value={site.siteId}>
                    {site.name} — {site.state}
                  </option>
                ))}
              </select>
            </div>

            {/* Language Selection */}
            <div className="mb-5">
              <label className="mb-2 block text-[11px] font-medium uppercase tracking-[0.1em] text-faint">
                Alert Languages
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const isSelected = selectedLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      onClick={() => toggleLanguage(lang)}
                      className={`flex items-center gap-2 rounded-md border px-3 py-2 text-[12px] transition-all ${
                        isSelected
                          ? "border-accent/50 bg-accent/10 text-accent"
                          : "border-line bg-bg text-muted hover:border-faint hover:text-text"
                      }`}
                    >
                      {isSelected ? <Check size={14} /> : <span className="h-3.5 w-3.5" />}
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message Input */}
            <div className="mb-6">
              <label className="mb-2 block text-[11px] font-medium uppercase tracking-[0.1em] text-faint">
                Alert Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                className="w-full resize-none rounded-md border border-line bg-bg px-3 py-2.5 text-[13px] text-text leading-relaxed focus:border-accent/50 focus:outline-none [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
              />
              <p className="mt-1.5 text-[10px] text-faint">
                This message will be sent in all selected languages.
              </p>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-3 border-t border-line pt-5">
              <button
                onClick={handleReset}
                className="rounded-md border border-line px-4 py-2.5 text-[12px] font-medium text-muted transition-colors hover:border-faint hover:text-text [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
              >
                Reset
              </button>
              <button
                onClick={handleSubmit}
                disabled={!selectedSiteId || isSubmitting}
                className="flex items-center gap-2 rounded-md bg-critical px-4 py-2.5 text-[12px] font-medium text-bg transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-offset-2 [&:focus-visible]:outline-critical"
              >
                {isSubmitting ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-bg border-t-transparent" />
                    Sending...
                  </>
                ) : (
                  <>
                    <AlertTriangle size={14} />
                    Send Warning Blast
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
