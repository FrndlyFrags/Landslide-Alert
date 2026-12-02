// -----------------------------------------------------------------------
// WarningModal.jsx
// WHAT: A pop-up confirmation dialog shown after the header's "Warning
//       blast" button is clicked. Confirms what was sent, to whom, and
//       in which languages.
// WHY: Sending a region-wide public warning is a serious action, so the
//      user needs clear confirmation of what actually happened.
// -----------------------------------------------------------------------
import { AnimatePresence, motion } from "framer-motion";
import { Siren, Users, X, CheckCircle } from "lucide-react";

export default function WarningModal({
  isOpen,
  onClose,
  siteName,
  languages,
  status,
  translatedMessages,
}) {
  const isSuccess = status === "sent";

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
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-md border border-line bg-surface rounded-lg shadow-2xl overflow-hidden"
            role="dialog"
            aria-label="Warning blast confirmation"
          >
            {/* Header with success/failure state */}
            <div
              className={`flex items-start justify-between gap-3 px-6 py-4 border-b ${
                isSuccess ? "border-critical/20 bg-critical/5" : "border-faint/20 bg-faint/5"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    isSuccess ? "bg-critical/10" : "bg-faint/10"
                  }`}
                >
                  {isSuccess ? (
                    <CheckCircle size={18} className="text-critical" />
                  ) : (
                    <Siren size={18} className="text-faint" />
                  )}
                </div>
                <div>
                  <h3 className="text-[13px] font-medium text-heading">
                    {isSuccess ? "Warning blast sent" : "Warning blast failed"}
                  </h3>
                  <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
                    {isSuccess ? "SMS · WhatsApp" : "Network error"}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
              >
                <X size={15} />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-4">
              {/* Site name */}
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-faint">
                  Target
                </span>
                <span className="text-[13px] font-medium text-text">{siteName}</span>
              </div>

              {/* Language chips */}
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.1em] text-faint">
                  Languages
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {languages.map((language) => (
                    <span
                      key={language}
                      className="border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent"
                    >
                      {language}
                    </span>
                  ))}
                </div>
              </div>

              {/* Translated messages (if available) */}
              {translatedMessages && Object.keys(translatedMessages).length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.1em] text-faint">
                    Message Preview
                  </p>
                  <div className="space-y-2">
                    {Object.entries(translatedMessages).map(([lang, msg]) => (
                      <div
                        key={lang}
                        className="rounded-md border border-line bg-bg/50 p-3"
                      >
                        <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.1em] text-faint">
                          {lang}
                        </p>
                        <p className="text-[12px] leading-relaxed text-text">
                          {msg}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recipients estimate */}
              <div className="flex items-center gap-2 border-t border-line pt-4">
                <Users size={13} className="text-faint" />
                <span className="font-mono text-[10px] text-faint">
                  Estimated recipients: ~1,200 residents
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-line px-6 py-4 bg-surface-2">
              <button
                onClick={onClose}
                aria-label="Dismiss warning"
                className="w-full rounded-md border border-line py-2.5 text-[12px] font-medium text-text transition-colors hover:border-faint hover:bg-surface [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
              >
                Dismiss confirmation
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
