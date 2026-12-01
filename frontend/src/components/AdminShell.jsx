// -----------------------------------------------------------------------
// AdminShell.jsx  (ADMIN PORTAL ONLY — never rendered by the landing page)
// -----------------------------------------------------------------------
// WHAT: Pure layout wrapper for the authorized dashboard: collapsible left
//       rail, a single flat summary strip, and the page content.
// SCOPE: UI/layout only. It holds no app state beyond the collapse toggle,
//        makes no API calls, and forwards children unchanged.
// -----------------------------------------------------------------------
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, List, TrafficCone, PanelLeftClose, PanelLeftOpen,
  Radar, ShieldAlert, MapPin, Radio, TrendingUp, LogOut, Menu, X,
} from "lucide-react";
import { getRiskColor } from "../utils/colorUtils";

const NAV_ITEMS = [
  { id: "shell-overview", label: "Overview", icon: LayoutDashboard },
  { id: "shell-sites", label: "Ranked Sites", icon: List },
  { id: "shell-rerouting", label: "Road Rerouting", icon: TrafficCone },
];

function scrollToPanel(panelId) {
  const el = document.getElementById(panelId);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function Stat({ icon: Icon, label, value, valueStyle, isLive }) {
  return (
    <div className="flex min-h-[36px] items-center gap-2 px-3 py-2">
      <div className="min-w-0 flex-shrink-0">
        <p className="text-[9px] uppercase tracking-[0.12em] text-faint">
          {label}
          {isLive && (
            <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent animate-live-pulse motion-reduce:animate-none" />
          )}
        </p>
        <p
          className="text-[13.5px] font-medium tabular-nums leading-tight"
          style={{ color: valueStyle }}
        >
          {value}
        </p>
      </div>
      <Icon size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
    </div>
  );
}

export default function AdminShell({ rankedSites, regionalScore, activeSensorNodes = 142, onLogout, copilot, children }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const sites = rankedSites ?? [];
  const topSite = sites[0];
  const blockedCount = sites.filter((site) => site.telemetry.roadStatus === "blocked").length;
  const scoreColor = getRiskColor(regionalScore.regionalScore);

  function handleNavClick(itemId) {
    scrollToPanel(itemId);
    setMobileDrawerOpen(false);
  }

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileDrawerOpen]);

  return (
    <div className="admin-shell flex h-screen overflow-hidden bg-bg text-text selection:bg-accent/25">
      {/* Mobile header — visible only below lg */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line bg-bg px-3 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center border border-line-soft text-accent">
            <Radar size={13} />
          </span>
          <span className="text-[11px] font-medium text-heading">Command Center</span>
        </div>
        <button
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open navigation"
          className="flex min-h-[36px] items-center justify-center rounded-sm px-2 text-muted transition-colors hover:bg-surface hover:text-heading [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
        >
          <Menu size={16} />
        </button>
      </div>

      {/* Mobile drawer overlay */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 lg:hidden"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "tween", duration: 0.2 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-line bg-bg lg:hidden"
              aria-label="Dashboard navigation"
            >
              {/* Drawer header */}
              <div className="flex h-12 items-center justify-between border-b border-line px-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center border border-line-soft text-accent">
                    <Radar size={13} />
                  </span>
                  <span className="text-[11px] font-medium text-heading">Command Center</span>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation"
                  className="flex min-h-[36px] items-center justify-center rounded-sm px-2 text-muted transition-colors hover:bg-surface hover:text-heading [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Drawer nav — mirrors desktop rail layout */}
              <nav className="flex-1 overflow-y-auto py-4">
                <p className="mb-2 px-4 font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Workspace</p>
                <div className="space-y-0.5 px-2">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavClick(item.id)}
                        className="flex min-h-[44px] w-full items-center gap-3 rounded-sm border-l border-transparent py-2.5 pl-3 text-[12px] text-muted transition-colors hover:border-accent/40 hover:bg-surface hover:text-heading [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
                      >
                        <Icon size={15} className="shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>

              {/* Drawer footer */}
              <div className="border-t border-line p-3 space-y-2">
                {copilot}
                <div className="flex items-center gap-2 rounded-sm border border-line-soft px-2.5 py-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok animate-live-pulse motion-reduce:animate-none" />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[11px] text-text">Authorized session</span>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.1em] text-faint">Command privileges</span>
                  </span>
                </div>
                <button
                  onClick={onLogout}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-sm py-2.5 pl-3 text-[11.5px] text-faint transition-colors hover:bg-surface hover:text-text [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
                >
                  <LogOut size={14} />
                  <span>Log out</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop sidebar — hidden on small screens */}
      <aside
        data-rail={isCollapsed ? "collapsed" : "expanded"}
        className={`hidden h-full shrink-0 flex-col border-r border-line bg-bg transition-[width] duration-200 lg:flex ${
          isCollapsed ? "w-14" : "w-56"
        }`}
        aria-label="Dashboard navigation"
      >
        {/* Brand */}
        <div className={`flex h-14 items-center border-b border-line ${isCollapsed ? "justify-center px-0" : "gap-2.5 px-4"}`}>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-line-soft text-accent">
            <Radar size={13} />
          </span>
          {!isCollapsed && (
            <span className="min-w-0 leading-none">
              <span className="block truncate text-[11.5px] font-medium tracking-tight leading-tight text-heading">
                Command Center
              </span>
              <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
                NER · Admin
              </span>
            </span>
          )}
        </div>

        {/* Navigation */}
        <div className={`flex-1 py-4 ${isCollapsed ? "px-2" : "px-3"}`}>
          {!isCollapsed && (
            <p className="mb-2 px-2 font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
              Workspace
            </p>
          )}
          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={`flex w-full items-center rounded-sm border-l py-2 text-[12px] text-muted transition-colors hover:bg-surface hover:text-heading ${
                    isCollapsed
                      ? "justify-center border-transparent px-0"
                      : "gap-2.5 border-transparent px-2.5 hover:border-accent/40"
                  }`}
                >
                  <Icon size={14} className="shrink-0" />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Session + collapse */}
        <div className={`border-t border-line py-3 ${isCollapsed ? "px-2" : "px-3"}`}>
          {copilot}
          {!isCollapsed && (
            <div className="mb-3 flex items-center gap-2 rounded-sm border border-line-soft px-2.5 py-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok animate-live-pulse motion-reduce:animate-none" />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[11px] text-text">Authorized session</span>
                <span className="block font-mono text-[9px] uppercase tracking-[0.1em] text-faint">
                  Command privileges
                </span>
              </span>
            </div>
          )}
          <button
            onClick={onLogout}
            title={isCollapsed ? "Log out" : undefined}
            className={`flex min-h-[36px] w-full items-center rounded-sm py-2 text-[11.5px] text-faint transition-colors hover:bg-surface hover:text-text ${
              isCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
            }`}
          >
            <LogOut size={14} />
            {!isCollapsed && <span>Log out</span>}
          </button>

          <button
            onClick={() => setIsCollapsed((current) => !current)}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!isCollapsed}
            className={`flex min-h-[36px] w-full items-center rounded-sm py-2 text-[11.5px] text-faint transition-colors hover:bg-surface hover:text-text ${
              isCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
            }`}
          >
            {isCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
            {!isCollapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* ---------------------------- Main column ---------------------------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Summary strip — scrolls horizontally on mobile, wraps as grid on wider screens */}
        <div className="flex shrink-0 gap-3 overflow-x-auto bg-bg/40 px-3 py-2 -mx-3 sm:grid sm:flex-nowrap sm:rounded-md lg:grid-cols-4" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
          <Stat
            icon={TrendingUp}
            label="Regional score"
            value={`${regionalScore.regionalScore.toFixed(1)}%`}
            valueStyle={scoreColor}
            isLive
          />
          <Stat
            icon={MapPin}
            label="Highest risk"
            value={topSite ? `${topSite.name.split(",")[0]} · ${topSite.risk.failureProbabilityPercent}%` : "—"}
            valueStyle={topSite ? getRiskColor(topSite.risk.failureProbabilityPercent) : undefined}
          />
          <Stat
            icon={ShieldAlert}
            label="Blocked roads"
            value={String(blockedCount)}
            valueStyle={blockedCount > 0 ? "var(--c-critical)" : "var(--c-ok)"}
          />
          <Stat
            icon={Radio}
            label="IoT nodes"
            value={`${activeSensorNodes} active`}
            isLive
          />
        </div>

        {/* Chrome + content passed through from App, exactly as mounted before */}
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
