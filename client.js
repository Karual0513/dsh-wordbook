/**
 * Browser half of dsh-wordbook.
 *
 * No build step and no imports from another DSH client package: React comes
 * from the host module loader, and all UI is rendered through registered slots.
 */
window.__ModuleLoader__.load({
  id: 'dsh-wordbook',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useState, useSyncExternalStore } = React;

    const PLUGIN_ID = 'dsh-wordbook';
    const ROUTE = '/api/dsh-wordbook';
    const MENU_WIDTH = 236;
    const MENU_HEIGHT = 196;
    const CARD_WIDTH = 380;
    const MAX_CACHE = 36;

    const CSS = `
/* Main vocabulary page */
.wb-page {
  height: 100%;
  overflow-y: auto;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
}
.wb-page *, .wb-page *::before, .wb-page *::after,
.wb-overlay-root, .wb-overlay-root *, .wb-overlay-root *::before, .wb-overlay-root *::after {
  box-sizing: border-box;
}
.wb-page-inner {
  width: 100%;
  max-width: 920px;
  min-height: 100%;
  margin: 0 auto;
  padding: 28px clamp(20px, 4vw, 40px) 56px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.wb-header { display: flex; flex-direction: column; gap: 6px; }
.wb-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.wb-title-icon {
  width: 32px; height: 32px; flex: none; border-radius: 9px;
  display: inline-flex; align-items: center; justify-content: center;
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent);
}
.wb-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; }
.wb-count {
  font-size: 12px; line-height: 18px; padding: 1px 8px; border-radius: 999px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
}
.wb-intro { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.wb-capabilities { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.wb-chip {
  display: inline-flex; align-items: center; gap: 6px; max-width: 100%;
  padding: 3px 10px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px; line-height: 18px;
}
.wb-chip-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wb-dot { width: 6px; height: 6px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }
.wb-chip-ready .wb-dot { background: var(--dsw-alias-state-success-primary); }
.wb-chip-warn { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, var(--dsw-alias-border-l1)); }
.wb-chip-warn .wb-dot { background: var(--dsw-alias-state-warn-primary); }
.wb-chip-brand .wb-dot { background: var(--dsw-alias-brand-primary); }
.wb-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.wb-search { flex: 1 1 230px; min-width: 0; position: relative; display: flex; align-items: center; }
.wb-search-icon { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--dsw-alias-label-secondary); pointer-events: none; display: inline-flex; }
.wb-input, .wb-textarea, .wb-select {
  width: 100%; min-width: 0; font: inherit; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  outline: none;
}
.wb-input, .wb-select { height: 36px; padding: 0 11px; font-size: 13px; line-height: 20px; }
.wb-search .wb-input { padding-left: 33px; }
.wb-textarea { padding: 8px 10px; font-size: 13px; line-height: 20px; resize: vertical; min-height: 60px; }
.wb-input::placeholder, .wb-textarea::placeholder { color: var(--dsw-alias-label-secondary); opacity: .85; }
.wb-input:focus, .wb-textarea:focus, .wb-select:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
.wb-select { width: auto; min-width: 118px; padding-right: 26px; cursor: pointer; }
.wb-select option { background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); }
.wb-btn {
  appearance: none; -webkit-appearance: none;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 32px; padding: 0 12px; flex: none;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit; font-size: 13px; line-height: 1; font-weight: 500; white-space: nowrap;
  cursor: pointer;
  transition: background-color .12s ease, border-color .12s ease, color .12s ease;
}
.wb-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.wb-btn:focus-visible, .wb-icon-btn:focus-visible, .wb-link-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.wb-btn:disabled { opacity: .55; cursor: not-allowed; }
.wb-btn svg { flex: none; }
.wb-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.wb-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 86%, var(--dsw-alias-label-primary)); }
.wb-btn-read {
  color: var(--dsw-alias-brand-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 42%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent);
}
.wb-btn-read:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.wb-btn-stop { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 44%, var(--dsw-alias-border-l2)); }
.wb-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, var(--dsw-alias-border-l2)); background: transparent; }
.wb-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent); }
.wb-btn-quiet { border-color: transparent; color: var(--dsw-alias-label-secondary); }
.wb-btn-quiet:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
.wb-list { display: flex; flex-direction: column; gap: 12px; }
.wb-card-item {
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  padding: 18px 20px;
  transition: border-color .12s ease;
}
@media (hover: hover) { .wb-card-item:hover { border-color: var(--dsw-alias-border-l2); } }
.wb-item-top { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 6px 16px; }
.wb-word-wrap { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 10px; min-width: 0; }
.wb-word { margin: 0; font-size: 20px; line-height: 28px; font-weight: 600; overflow-wrap: anywhere; }
.wb-pos {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 6px;
  font-size: 12px; line-height: 1; font-weight: 500; color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
  white-space: nowrap;
}
.wb-saved-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; font-size: 12px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.wb-revised { display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 4px; background: var(--dsw-alias-bg-layer-2); font-size: 11px; }
.wb-meaning { margin-top: 14px; padding-left: 12px; border-left: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 62%, transparent); display: flex; flex-direction: column; gap: 6px; }
.wb-meaning-label { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.wb-meaning-text { font-size: 16px; line-height: 26px; font-weight: 500; white-space: pre-wrap; overflow-wrap: anywhere; }
.wb-general { font-size: 13px; line-height: 21px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.wb-general strong { font-weight: 500; margin-right: 6px; }
.wb-note { font-size: 13px; line-height: 21px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); border-radius: 8px; padding: 8px 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
.wb-context { margin-top: 12px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.wb-context > summary { width: fit-content; cursor: pointer; user-select: none; border-radius: 4px; }
.wb-context > summary:hover { color: var(--dsw-alias-label-primary); }
.wb-context > summary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.wb-context blockquote { margin: 8px 0 0; padding: 9px 12px; border-left: 2px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); border-radius: 0 8px 8px 0; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 21px; max-height: 168px; overflow: auto; }
.wb-item-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.wb-item-actions .wb-spacer { flex: 1 1 auto; }
.wb-link-btn { appearance: none; border: 0; background: transparent; padding: 4px 6px; border-radius: 5px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 20px; cursor: pointer; }
.wb-link-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.wb-link-btn:disabled { opacity: .55; cursor: not-allowed; }
.wb-edit { margin-top: 14px; display: flex; flex-direction: column; gap: 12px; }
.wb-edit-grid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 12px; }
.wb-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.wb-field > span { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.wb-edit-actions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.wb-edit-message { flex: 1 1 200px; min-height: 20px; margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-state-error-primary); }
.wb-banner-error {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
  padding: 11px 13px; border-radius: 10px; font-size: 13px; line-height: 20px;
  color: var(--dsw-alias-label-primary);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
}
.wb-empty, .wb-loading {
  min-height: 260px; padding: 34px 24px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1);
  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 10px;
}
.wb-empty-art {
  width: 58px; height: 58px; border-radius: 16px; display: inline-flex; align-items: center; justify-content: center;
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
  margin-bottom: 2px;
}
.wb-empty-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
.wb-empty-text { margin: 0; max-width: 530px; font-size: 13px; line-height: 21px; color: var(--dsw-alias-label-secondary); }
.wb-steps { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.wb-step { padding: 5px 10px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.wb-loading-text { display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.wb-no-matches { padding: 24px 16px; text-align: center; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); border: 1px dashed var(--dsw-alias-border-l2); border-radius: 12px; }
.wb-footnote { margin: 2px 0 0; font-size: 12px; line-height: 19px; color: var(--dsw-alias-label-secondary); }

/* Frame-wide overlay: selection menu, translation card, read-aloud pill, toast */
.wb-overlay-root {
  position: fixed; inset: 0; z-index: 1000; pointer-events: none;
  color: var(--dsw-alias-label-primary);
  font-family: inherit; font-size: 13px; line-height: 20px;
}
.wb-menu {
  position: fixed; width: 236px; padding: 6px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 8px 26px color-mix(in srgb, var(--dsw-alias-bg-base) 72%, transparent);
  pointer-events: auto;
}
.wb-menu-preview { padding: 5px 8px 8px; margin-bottom: 4px; border-bottom: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wb-menu-item {
  appearance: none; -webkit-appearance: none; width: 100%; height: 38px; padding: 0 8px; border: 0; border-radius: 7px;
  display: flex; align-items: center; gap: 10px;
  background: transparent; color: var(--dsw-alias-label-primary);
  font: inherit; font-size: 13px; line-height: 20px; text-align: left; cursor: pointer;
}
.wb-menu-item:hover { background: var(--dsw-alias-bg-layer-2); }
.wb-menu-item:focus-visible { outline: 1px solid var(--dsw-alias-brand-primary); outline-offset: -1px; background: var(--dsw-alias-bg-layer-2); }
.wb-menu-icon { width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center; flex: none; color: var(--dsw-alias-brand-primary); }
.wb-menu-label { flex: 1; min-width: 0; }
.wb-menu-hint { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.wb-translation-card {
  position: fixed; padding: 14px 16px 15px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 10px 32px color-mix(in srgb, var(--dsw-alias-bg-base) 74%, transparent);
  max-height: calc(100vh - 24px); overflow-y: auto;
  pointer-events: auto;
}
.wb-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.wb-card-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.wb-card-kicker svg { color: var(--dsw-alias-brand-primary); }
.wb-icon-btn { appearance: none; -webkit-appearance: none; width: 26px; height: 26px; flex: none; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.wb-icon-btn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.wb-card-term { margin: 0; font-size: 17px; line-height: 25px; font-weight: 600; overflow-wrap: anywhere; }
.wb-card-primary { margin: 5px 0 0; font-size: 17px; line-height: 27px; font-weight: 500; white-space: pre-wrap; overflow-wrap: anywhere; }
.wb-card-duplicate-copy { margin: 0 0 6px; font-size: 13px; line-height: 21px; color: var(--dsw-alias-label-secondary); }
.wb-card-block { margin-top: 10px; }
.wb-card-caption { margin: 0 0 3px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.wb-card-copy { margin: 0; font-size: 13px; line-height: 21px; overflow-wrap: anywhere; white-space: pre-wrap; }
.wb-card-copy.secondary { color: var(--dsw-alias-label-secondary); }
.wb-card-note { margin: 0; padding: 8px 10px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; overflow-wrap: anywhere; }
.wb-card-context { margin-top: 10px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.wb-card-context > summary { width: fit-content; cursor: pointer; user-select: none; border-radius: 4px; }
.wb-card-context > summary:hover { color: var(--dsw-alias-label-primary); }
.wb-card-context > summary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.wb-card-context blockquote { margin: 7px 0 0; padding: 8px 10px; border-left: 2px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); border-radius: 0 8px 8px 0; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 20px; max-height: 150px; overflow: auto; }
.wb-card-loading { display: flex; align-items: center; gap: 8px; padding: 10px 0 4px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.wb-card-error { display: flex; align-items: flex-start; gap: 7px; margin-top: 9px; padding: 9px 10px; border-radius: 8px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent); }
.wb-card-footer { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 13px; }
.wb-card-footer .wb-spacer { flex: 1 1 auto; }
.wb-card-meta { margin: 10px 0 0; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.wb-status-stack { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 8px; width: max-content; max-width: calc(100vw - 24px); pointer-events: none; }
.wb-status-stack > * { pointer-events: auto; }
.wb-pill {
  max-width: min(560px, calc(100vw - 24px)); padding: 8px 10px 8px 12px; border-radius: 999px;
  display: flex; align-items: center; gap: 8px;
  background: var(--dsw-alias-bg-overlay);
  border: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
  font-size: 13px; line-height: 20px;
  box-shadow: 0 6px 20px color-mix(in srgb, var(--dsw-alias-bg-base) 64%, transparent);
}
.wb-pill-loading { padding-right: 6px; }
.wb-pill-error { border-radius: 12px; border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-primary); padding-right: 6px; align-items: flex-start; }
.wb-pill-error .wb-pill-text { white-space: normal; padding-top: 1px; }
.wb-pill-error > svg { color: var(--dsw-alias-state-error-primary); flex: none; margin-top: 2px; }
.wb-pill-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wb-pill-action { appearance: none; -webkit-appearance: none; border: 0; border-radius: 6px; height: 26px; padding: 0 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 20px; cursor: pointer; flex: none; }
.wb-pill-action:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, var(--dsw-alias-bg-layer-2)); }
.wb-pill-action:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.wb-bars { display: inline-flex; align-items: flex-end; justify-content: center; gap: 2px; width: 16px; height: 14px; flex: none; }
.wb-bars i { display: block; width: 2px; border-radius: 1px; background: var(--dsw-alias-brand-primary); animation: wb-bar 0.9s ease-in-out infinite; }
.wb-bars i:nth-child(1) { height: 5px; animation-delay: -0.2s; }
.wb-bars i:nth-child(2) { height: 11px; animation-delay: -0.45s; }
.wb-bars i:nth-child(3) { height: 7px; animation-delay: -0.1s; }
.wb-bars i:nth-child(4) { height: 12px; animation-delay: -0.35s; }
.wb-toast {
  max-width: min(520px, calc(100vw - 24px)); padding: 9px 12px; border-radius: 10px;
  background: var(--dsw-alias-bg-overlay);
  border: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
  font-size: 13px; line-height: 20px; overflow-wrap: anywhere;
  box-shadow: 0 6px 20px color-mix(in srgb, var(--dsw-alias-bg-base) 64%, transparent);
}
.wb-toast-success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 50%, var(--dsw-alias-border-l2)); }
.wb-toast-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 52%, var(--dsw-alias-border-l2)); }
.wb-toast-busy { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-label-secondary); }
.wb-spinner { width: 14px; height: 14px; flex: none; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); border-top-color: var(--dsw-alias-brand-primary); animation: wb-spin 0.8s linear infinite; }
.wb-spinner-dark { border-color: color-mix(in srgb, var(--dsw-alias-bg-base) 30%, transparent); border-top-color: var(--dsw-alias-bg-base); }
@keyframes wb-spin { to { transform: rotate(360deg); } }
@keyframes wb-bar { 0%, 100% { transform: scaleY(0.55); } 50% { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) {
  .wb-spinner { animation-duration: 1.8s; }
  .wb-bars i { animation: none; }
  .wb-btn, .wb-card-item { transition: none; }
}
@media (max-width: 620px) {
  .wb-edit-grid { grid-template-columns: minmax(0, 1fr); }
  .wb-page-inner { padding-top: 22px; }
  .wb-card-item { padding: 15px 15px; }
  .wb-select { flex: 1 1 130px; }
  .wb-toolbar > .wb-btn { flex: 1 1 auto; }
}
`;

    function clamp(value, minimum, maximum) {
      return Math.max(minimum, Math.min(maximum, value));
    }

    function errorText(error) {
      if (error?.name === 'AbortError') return '已取消。';
      if (error?.name === 'TimeoutError') return '请求超时，请稍后重试。';
      const message = typeof error?.message === 'string' && error.message.trim() !== ''
        ? error.message
        : '操作失败，请稍后重试。';
      return message;
    }

    async function readFailure(response) {
      let payload;
      try {
        payload = await response.json();
      } catch {
        payload = undefined;
      }
      const error = new Error(payload?.error?.message || `请求失败（HTTP ${response.status}）。`);
      if (payload?.error?.code) error.code = payload.error.code;
      return error;
    }

    async function requestJson(payload, options = {}) {
      const timeout = AbortSignal.timeout(options.timeoutMs ?? 20000);
      const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
      let response;
      try {
        response = await fetch(ROUTE, {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          signal,
        });
      } catch (error) {
        if (options.signal?.aborted || error?.name === 'AbortError') throw error;
        if (error?.name === 'TimeoutError') throw new Error('请求超时，请稍后重试。');
        throw new Error('无法连接词汇库服务，请确认 dsh-wordbook 插件已加载。');
      }
      if (!response.ok) throw await readFailure(response);
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('词汇库服务返回了无法解析的响应。');
      }
      if (!data || data.ok !== true) {
        const error = new Error(data?.error?.message || '词汇库请求失败，请稍后重试。');
        if (data?.error?.code) error.code = data.error.code;
        throw error;
      }
      return data;
    }

    async function requestAudio(text, signal) {
      let response;
      try {
        response = await fetch(ROUTE, {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'speak', text }),
          signal,
        });
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') throw error;
        if (error?.name === 'TimeoutError') throw new Error('语音合成超时，请稍后重试。');
        throw new Error('无法连接内置朗读服务，请确认 DSH 正在运行。');
      }
      if (!response.ok) throw await readFailure(response);
      const blob = await response.blob();
      if (!blob || blob.size === 0) throw new Error('内置语音服务没有返回音频，请稍后再试。');
      return blob;
    }

    /* ---------------------------------------------------------------------
     * Selection capture and context extraction
     * ------------------------------------------------------------------- */

    function normalizeSpace(text) {
      return String(text ?? '')
        .replace(/\u00a0/g, ' ')
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .map(line => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    function clipContext(raw, selected) {
      const text = normalizeSpace(raw);
      const max = 2400;
      if (text.length <= max) return text;
      const needle = String(selected ?? '').trim();
      let index = needle === '' ? -1 : text.indexOf(needle);
      if (index < 0 && needle !== '') index = text.toLowerCase().indexOf(needle.toLowerCase());
      if (index < 0) return text.slice(0, max);
      const budget = Math.max(0, max - needle.length);
      const start = Math.max(0, index - Math.floor(budget / 2));
      return text.slice(start, start + max);
    }

    function nearestContextElement(element, selectedText) {
      // Do not stop at an inline <code> element: its enclosing paragraph,
      // list item or table cell holds the sentence needed for contextual meaning.
      const preferred = element.closest?.('pre, td, th, blockquote, li, p, dd, dt, figcaption, h1, h2, h3, h4, h5, h6');
      if (preferred) return preferred;
      let node = element;
      for (let depth = 0; depth < 6 && node && node !== document.body && node !== document.documentElement; depth += 1) {
        const text = normalizeSpace(node.innerText || node.textContent || '');
        if (text.length >= Math.min(selectedText.length + 24, 220)) return node;
        node = node.parentElement;
      }
      return element;
    }

    function readSelection(event) {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return undefined;
      const raw = selection.toString();
      const text = normalizeSpace(raw);
      if (text === '') return undefined;
      const range = selection.getRangeAt(0);
      const rects = [...range.getClientRects()];
      const keyboardTriggered = event.clientX === 0 && event.clientY === 0;
      // A stale selection elsewhere on the page must not hijack a normal
      // right-click. Only act when the pointer is on the selected text itself.
      // A keyboard-invoked context menu (Menu key / Shift+F10) has no pointer
      // position; anchor its menu to the first line of the selection instead.
      const onSelection = keyboardTriggered || rects.some(rect =>
        event.clientX >= rect.left - 6 && event.clientX <= rect.right + 6
        && event.clientY >= rect.top - 6 && event.clientY <= rect.bottom + 6);
      if (!onSelection) return undefined;
      const firstRect = rects.find(rect => rect.width > 0 || rect.height > 0);
      const anchorPoint = keyboardTriggered && firstRect
        ? { x: firstRect.left + Math.min(firstRect.width / 2, 180), y: firstRect.bottom }
        : { x: event.clientX, y: event.clientY };
      const anchorNode = selection.anchorNode;
      const anchorElement = anchorNode?.nodeType === 1 ? anchorNode : anchorNode?.parentElement;
      if (!anchorElement) return undefined;
      if (anchorElement.closest?.('[data-dsh-wordbook-ui]')) return undefined;
      if (anchorElement.closest?.('input, textarea, [contenteditable=""], [contenteditable="true"], [role="textbox"]')) return undefined;
      let context = '';
      let sourceType = 'text';
      const pre = anchorElement.closest?.('pre');
      const inlineCode = anchorElement.closest?.('code');
      if (pre) {
        sourceType = 'code';
        context = clipContext(pre.innerText || pre.textContent || '', text);
      } else {
        const host = nearestContextElement(anchorElement, text);
        context = clipContext(host.innerText || host.textContent || '', text);
        // Keep the source category, but the paragraph remains the context for
        // an inline code token such as `ctx.textToSpeech`.
        if (inlineCode) sourceType = 'code';
      }
      const pageTitle = normalizeSpace(document.title || '').replace(/\s+[—-]\s+DeepSeek Harness\s*$/i, '');
      return {
        text,
        context,
        source: pageTitle || 'DeepSeek Harness',
        sourceType,
        x: anchorPoint.x,
        y: anchorPoint.y,
      };
    }

    /* ---------------------------------------------------------------------
     * Icons (inline, currentColor; no icon-font or external dependency)
     * ------------------------------------------------------------------- */

    function Icon({ size = 16, children, strokeWidth = 1.8, fill = 'none', ...rest }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill,
        stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', focusable: 'false', ...rest,
      }, children);
    }

    function BookWaveIcon({ size = 18 }) {
      return h(Icon, { size }, [
        h('path', { key: 'left', d: 'M12 6.7C9.9 5.1 7 4.5 4.2 5v13.6c2.8-.5 5.7.1 7.8 1.7' }),
        h('path', { key: 'right', d: 'M12 6.7c2.1-1.6 5-2.2 7.8-1.7v13.6c-2.8-.5-5.7.1-7.8 1.7z' }),
        h('path', { key: 'spine', d: 'M12 6.7v13.6' }),
        h('path', { key: 'line1', d: 'M6.3 9c1.5-.1 2.8.2 3.9.8' }),
        h('path', { key: 'line2', d: 'M6.3 12.4c1.5-.1 2.8.2 3.9.8' }),
        h('path', { key: 'wave1', d: 'M15.5 10.2c1 .8 1 2.7 0 3.6' }),
        h('path', { key: 'wave2', d: 'M17.8 8.8c2 1.7 2 5.5 0 7.2' }),
      ]);
    }

    function SpeakerIcon({ size = 16 }) {
      return h(Icon, { size }, [
        h('path', { key: 'body', d: 'M4 9.6h3.1l4.4-3.5v11.8L7.1 14.4H4z' }),
        h('path', { key: 'wave1', d: 'M15.1 9.2c1.3 1.6 1.3 4 0 5.6' }),
        h('path', { key: 'wave2', d: 'M17.9 6.8c2.9 2.9 2.9 7.5 0 10.4' }),
      ]);
    }

    function StopIcon({ size = 16 }) {
      return h(Icon, { size, fill: 'currentColor' }, h('rect', { x: 6.2, y: 6.2, width: 11.6, height: 11.6, rx: 2.2, stroke: 'none' }));
    }

    function TranslateIcon({ size = 16 }) {
      return h(Icon, { size }, [
        h('path', { key: 'a', d: 'M4 5.5h8.4M8.2 3.5v2' }),
        h('path', { key: 'b', d: 'M5.6 5.5c.4 3.1 2.2 5.6 4.9 7.2' }),
        h('path', { key: 'c', d: 'M11.2 5.5c-.5 2.9-2.4 5.5-5.4 7.3' }),
        h('path', { key: 'd', d: 'M13.4 20l3.7-9 3.7 9' }),
        h('path', { key: 'e', d: 'M14.7 17.1h4.8' }),
      ]);
    }

    function BookmarkPlusIcon({ size = 16 }) {
      return h(Icon, { size }, [
        h('path', { key: 'bookmark', d: 'M6 4.7A1.7 1.7 0 0 1 7.7 3h8.6A1.7 1.7 0 0 1 18 4.7V21l-6-3.8L6 21z' }),
        h('path', { key: 'plus-h', d: 'M9.4 9.2h5.2' }),
        h('path', { key: 'plus-v', d: 'M12 6.6v5.2' }),
      ]);
    }

    function SearchIcon({ size = 15 }) {
      return h(Icon, { size }, [
        h('circle', { key: 'c', cx: 10.7, cy: 10.7, r: 6.2 }),
        h('path', { key: 'l', d: 'M15.4 15.4 20 20' }),
      ]);
    }

    function RefreshIcon({ size = 15 }) {
      return h(Icon, { size }, [
        h('path', { key: 'a', d: 'M20 5v5h-5' }),
        h('path', { key: 'b', d: 'M4 19v-5h5' }),
        h('path', { key: 'c', d: 'M5.4 8.4A7.9 7.9 0 0 1 19 9.6' }),
        h('path', { key: 'd', d: 'M18.6 15.6A7.9 7.9 0 0 1 5 14.4' }),
      ]);
    }

    function EditIcon({ size = 15 }) {
      return h(Icon, { size }, [
        h('path', { key: 'a', d: 'M4 20l4.2-1L18.7 8.5a2.1 2.1 0 0 0-3-3L5.2 16z' }),
        h('path', { key: 'b', d: 'm13.9 6.4 3 3' }),
      ]);
    }

    function TrashIcon({ size = 15 }) {
      return h(Icon, { size }, [
        h('path', { key: 'a', d: 'M4 7h16' }),
        h('path', { key: 'b', d: 'M9 7V4.5h6V7' }),
        h('path', { key: 'c', d: 'M6.5 7l.8 13h9.4l.8-13' }),
        h('path', { key: 'd', d: 'M10 11v5M14 11v5' }),
      ]);
    }

    function CloseIcon({ size = 15 }) {
      return h(Icon, { size, strokeWidth: 1.9 }, [
        h('path', { key: 'a', d: 'M6 6l12 12' }),
        h('path', { key: 'b', d: 'M18 6 6 18' }),
      ]);
    }

    function AlertIcon({ size = 15 }) {
      return h(Icon, { size }, [
        h('circle', { key: 'c', cx: 12, cy: 12, r: 9 }),
        h('path', { key: 'a', d: 'M12 7.5v5.2' }),
        h('path', { key: 'b', d: 'M12 16.2h.01' }),
      ]);
    }

    function CheckIcon({ size = 15 }) {
      return h(Icon, { size, strokeWidth: 2 }, h('path', { d: 'M5 12.5l4.2 4.2L19 7' }));
    }

    /* ---------------------------------------------------------------------
     * Controller: one owner for network calls, audio, and component state
     * ------------------------------------------------------------------- */

    class WordbookController {
      constructor() {
        this.listeners = new Set();
        this.state = {
          menu: null,
          card: null,
          player: { phase: 'idle', text: '', message: '' },
          toast: null,
          vocab: { items: [], status: null, loading: false, loaded: false, error: '' },
        };
        this.audioSeq = 0;
        this.audioAbort = null;
        this.audioElement = null;
        this.audioUrl = null;
        this.cardSeq = 0;
        this.cardAbort = null;
        this.toastSeq = 0;
        this.toastTimer = null;
        this.refreshSeq = 0;
        this.cache = new Map();
        this.disposed = false;
        this.menuReturnFocus = null;
        this.openLibraryHandler = null;
        this.subscribe = this.subscribe.bind(this);
        this.getState = this.getState.bind(this);
      }

      subscribe(listener) {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
      }

      getState() {
        return this.state;
      }

      setState(updater) {
        if (this.disposed) return;
        const next = typeof updater === 'function' ? updater(this.state) : { ...this.state, ...updater };
        if (next === this.state) return;
        this.state = next;
        for (const listener of [...this.listeners]) {
          try { listener(); } catch { /* a view failure must not stop other views */ }
        }
      }

      notify(message, tone = 'info', duration = 3600) {
        const id = ++this.toastSeq;
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastTimer = null;
        this.setState(state => ({ ...state, toast: { id, message, tone } }));
        if (duration > 0) {
          this.toastTimer = setTimeout(() => {
            this.toastTimer = null;
            this.setState(state => state.toast?.id === id ? { ...state, toast: null } : state);
          }, duration);
        }
      }

      dismissToast() {
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastTimer = null;
        this.setState(state => ({ ...state, toast: null }));
      }

      openMenu(info) {
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        this.menuReturnFocus = active && typeof active.focus === 'function' ? active : null;
        this.setState(state => ({ ...state, menu: info }));
      }

      closeMenu(options = {}) {
        const restoreFocus = options.restoreFocus !== false;
        const hadMenu = this.state.menu !== null;
        const target = this.menuReturnFocus;
        this.menuReturnFocus = null;
        this.setState(state => state.menu ? { ...state, menu: null } : state);
        if (hadMenu && restoreFocus && target && typeof target.focus === 'function') {
          const restore = () => {
            try {
              if (target.isConnected !== false) target.focus({ preventScroll: true });
            } catch { /* the original target may belong to an unmounted view */ }
          };
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restore);
          else queueMicrotask(restore);
        }
      }

      /* ----- vocabulary data ----- */

      updateVocabItems(state, items) {
        const status = state.vocab.status ? { ...state.vocab.status, count: items.length } : state.vocab.status;
        return { ...state, vocab: { ...state.vocab, items, status } };
      }

      mergeItem(item) {
        this.setState(state => {
          if (!state.vocab.loaded) return state;
          const exists = state.vocab.items.some(entry => entry.id === item.id);
          const items = exists
            ? state.vocab.items.map(entry => entry.id === item.id ? item : entry)
            : [item, ...state.vocab.items];
          return this.updateVocabItems(state, items);
        });
      }

      async refreshVocab(options = {}) {
        const requestId = ++this.refreshSeq;
        if (!options.quiet) {
          this.setState(state => ({ ...state, vocab: { ...state.vocab, loading: true, error: '' } }));
        }
        try {
          const data = await requestJson({ action: 'list' }, { timeoutMs: 15000 });
          if (requestId !== this.refreshSeq) return;
          this.setState(state => ({
            ...state,
            vocab: {
              items: Array.isArray(data.items) ? data.items : [],
              status: data.status || null,
              loading: false,
              loaded: true,
              error: '',
            },
          }));
        } catch (error) {
          if (requestId !== this.refreshSeq) return;
          this.setState(state => ({
            ...state,
            vocab: { ...state.vocab, loading: false, loaded: true, error: errorText(error) },
          }));
        }
      }

      ensureVocabLoaded() {
        if (this.state.vocab.loading) return;
        // Refresh on every mount of the panel: another window, a Host reload, or
        // a direct edit of the local file may have changed the library since
        // the page was last visible. The first load shows the loading state;
        // later visits refresh quietly so the list does not flash empty.
        void this.refreshVocab({ quiet: this.state.vocab.loaded });
      }

      async updateEntry(id, patch) {
        const data = await requestJson({ action: 'update', id, patch }, { timeoutMs: 15000 });
        this.mergeItem(data.item);
        this.notify('已保存人工修订。', 'success', 3000);
        return data.item;
      }

      async deleteEntry(id) {
       try {
          await requestJson({ action: 'delete', id }, { timeoutMs: 15000 });
          this.setState(state => this.updateVocabItems(state, state.vocab.items.filter(item => item.id !== id)));
          this.notify('已从词汇库中删除该词条。', 'success', 3000);
        } catch (error) {
          this.notify(errorText(error), 'error', 6500);
          throw error;
        }
      }

      /* ----- translation and saving ----- */

      cacheKey(text, context) {
        return `${text}\u0001${context}`;
      }

      cacheGet(text, context) {
        return this.cache.get(this.cacheKey(text, context));
      }

      cacheSet(text, context, data) {
        const key = this.cacheKey(text, context);
        if (this.cache.has(key)) this.cache.delete(key);
        this.cache.set(key, data);
        while (this.cache.size > MAX_CACHE) {
          const oldest = this.cache.keys().next().value;
          this.cache.delete(oldest);
        }
      }

      async translateSelection(selection, signal) {
        return requestJson({
          action: 'translate',
          term: selection.text,
          context: selection.context || '',
        }, { signal, timeoutMs: 90000 });
      }

      openTranslationFromMenu() {
        const info = this.state.menu;
        if (!info) return;
        this.closeMenu({ restoreFocus: false });
        this.openTranslation(info);
      }

      openTranslation(info) {
        this.closeCard();
        const id = ++this.cardSeq;
        const card = {
          id,
          status: 'loading',
          text: info.text,
          context: info.context || '',
          source: info.source || '',
          sourceType: info.sourceType || 'text',
          x: info.x,
          y: info.y,
          translation: '',
          generalMeaning: '',
          partOfSpeech: '',
          note: '',
          model: null,
          error: '',
          saved: false,
          saving: false,
          saveError: '',
          existing: null,
        };
        this.setState(state => ({ ...state, card }));
        void this.runCardTranslation(card);
      }

      /** Show what is already stored instead of translating or saving a duplicate. */
      openDuplicate(info, existing) {
        this.closeCard();
        const id = ++this.cardSeq;
        const card = {
          id,
          status: 'duplicate',
          text: info.text,
          context: info.context || existing.context || '',
          source: info.source || existing.source || '',
          sourceType: info.sourceType || existing.sourceType || 'text',
          x: info.x,
          y: info.y,
          translation: '',
          generalMeaning: '',
          partOfSpeech: '',
          note: '',
          model: null,
          error: '',
          saved: false,
          saving: false,
          saveError: '',
          existing,
        };
        this.setState(state => ({ ...state, card }));
      }

      async runCardTranslation(card) {
        const controller = new AbortController();
        this.cardAbort = controller;
        try {
          const data = await this.translateSelection(card, controller.signal);
          if (controller.signal.aborted || this.state.card?.id !== card.id) return;
          this.cacheSet(card.text, card.context, data);
          this.setState(state => {
            if (state.card?.id !== card.id) return state;
            return {
              ...state,
              card: {
                ...state.card,
                status: 'success',
                translation: data.translation || '',
                generalMeaning: data.generalMeaning || '',
                partOfSpeech: data.partOfSpeech || '',
                note: data.note || '',
                model: data.model || null,
                error: '',
              },
            };
          });
        } catch (error) {
          if (controller.signal.aborted || this.state.card?.id !== card.id) return;
          this.setState(state => {
            if (state.card?.id !== card.id) return state;
            return { ...state, card: { ...state.card, status: 'error', error: errorText(error) } };
          });
        } finally {
          if (this.cardAbort === controller) this.cardAbort = null;
        }
      }

      retryCard() {
        const current = this.state.card;
        if (!current) return;
        if (this.cardAbort) this.cardAbort.abort();
        const next = { ...current, status: 'loading', error: '' };
        this.setState(state => state.card?.id === current.id ? { ...state, card: next } : state);
        void this.runCardTranslation(next);
      }

      closeCard() {
        if (this.cardAbort) {
          this.cardAbort.abort();
          this.cardAbort = null;
        }
        this.setState(state => state.card ? { ...state, card: null } : state);
      }

      async findExisting(term) {
        const data = await requestJson({ action: 'lookup', term }, { timeoutMs: 15000 });
        return data.item || null;
      }

      async addSelection(info, precomputed) {
        // Check before calling the model: a duplicate should cost neither a
        // translation request nor an overwrite of a human correction.
        const existing = await this.findExisting(info.text);
        if (existing) return { created: false, existing: true, item: existing };
        let data = precomputed || this.cacheGet(info.text, info.context || '');
        if (!data) {
          this.notify('正在生成语境释义并入库…', 'busy', 0);
          data = await this.translateSelection(info);
          this.cacheSet(info.text, info.context || '', data);
        }
        const result = await requestJson({
          action: 'add',
          term: info.text,
          translation: data.translation,
          generalMeaning: data.generalMeaning || '',
          partOfSpeech: data.partOfSpeech || '',
          note: data.note || '',
          context: info.context || '',
          source: info.source || '',
          sourceType: info.sourceType || 'text',
        }, { timeoutMs: 20000 });
        if (result.created === false) {
          return { created: false, existing: true, item: result.item };
        }
        this.mergeItem(result.item);
        if (this.state.vocab.loaded) {
          this.setState(state => ({ ...state, vocab: { ...state.vocab, status: result.status || state.vocab.status } }));
        }
        // Re-read so the page also has older entries when this was the first add
        // since startup, and so the count/capability chips stay authoritative.
        void this.refreshVocab({ quiet: true });
        this.notify(`已入库：${result.item.term} — ${result.item.translation}`, 'success', 4600);
        return result;
      }

      async addFromMenu() {
        const info = this.state.menu;
        if (!info) return;
        this.closeMenu({ restoreFocus: false });
        try {
          const result = await this.addSelection(info);
          if (result.existing) this.openDuplicate(info, result.item);
        } catch (error) {
          this.notify(errorText(error), 'error', 6800);
        }
      }

      async addFromCard() {
        const card = this.state.card;
        if (!card || card.status !== 'success' || card.saved || card.saving) return;
        this.setState(state => state.card?.id === card.id ? {
          ...state,
          card: { ...state.card, saving: true, saveError: '' },
        } : state);
        try {
          const result = await this.addSelection(card, card);
          if (result.existing) {
            this.setState(state => state.card?.id === card.id ? {
              ...state,
              card: { ...state.card, status: 'duplicate', existing: result.item, saving: false, saved: false, saveError: '' },
            } : state);
            return;
          }
          this.setState(state => state.card?.id === card.id ? {
            ...state,
            card: { ...state.card, saving: false, saved: true, itemId: result.item.id, saveError: '' },
          } : state);
        } catch (error) {
          this.setState(state => state.card?.id === card.id ? {
            ...state,
            card: { ...state.card, saving: false, saveError: errorText(error) },
          } : state);
        }
      }

      goToLibrary() {
        this.closeCard();
        try {
          this.openLibraryHandler?.();
        } catch { /* navigation is optional; closing the card still succeeds */ }
      }

      /* ----- speech playback ----- */

      releaseAudio() {
        if (this.audioElement) {
          try { this.audioElement.pause(); } catch { /* already detached */ }
          this.audioElement.removeAttribute?.('src');
          this.audioElement = null;
        }
        if (this.audioUrl) {
          URL.revokeObjectURL(this.audioUrl);
          this.audioUrl = null;
        }
        if (this.audioAbort) {
          this.audioAbort.abort();
          this.audioAbort = null;
        }
      }

      stopSpeaking() {
        this.audioSeq += 1;
        this.releaseAudio();
        this.setState(state => state.player.phase === 'idle'
          ? state
          : { ...state, player: { phase: 'idle', text: '', message: '' } });
      }

      failSpeaking(seq, message) {
        if (seq !== this.audioSeq) return;
        this.audioSeq += 1;
        this.releaseAudio();
        this.setState(state => ({ ...state, player: { phase: 'error', text: state.player.text, message } }));
      }

      async speak(text) {
        const clean = normalizeSpace(text);
        if (clean === '') {
          this.notify('没有可朗读的文字。', 'error', 3200);
          return;
        }
        const current = this.state.player;
        if ((current.phase === 'loading' || current.phase === 'playing') && current.text === clean) {
          this.stopSpeaking();
          return;
        }
        // Explicit user action may restart an errored pill of the same text.
        this.stopSpeaking();
        const seq = ++this.audioSeq;
        const controller = new AbortController();
        this.audioAbort = controller;
        this.setState(state => ({ ...state, player: { phase: 'loading', text: clean, message: '' } }));
        try {
          const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]);
          const blob = await requestAudio(clean, signal);
          if (seq !== this.audioSeq) return;
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          this.audioUrl = url;
          this.audioElement = audio;
          audio.addEventListener('ended', () => {
            if (seq !== this.audioSeq) return;
            this.audioSeq += 1;
            this.releaseAudio();
            this.setState(state => ({ ...state, player: { phase: 'idle', text: '', message: '' } }));
          }, { once: true });
          audio.addEventListener('error', () => {
            this.failSpeaking(seq, '内置语音返回的音频无法播放，请重试。');
          }, { once: true });
          this.setState(state => ({ ...state, player: { phase: 'playing', text: clean, message: '' } }));
          try {
            await audio.play();
          } catch (error) {
            if (seq !== this.audioSeq) return;
            if (error?.name === 'AbortError') return;
            if (error?.name === 'NotAllowedError') {
              this.failSpeaking(seq, '浏览器阻止了自动播放，请再次点击朗读按钮。');
            } else {
              this.failSpeaking(seq, '无法播放朗读音频，请稍后重试。');
            }
          }
        } catch (error) {
          if (seq !== this.audioSeq) return;
          if (error?.name === 'AbortError') return;
          this.failSpeaking(seq, errorText(error));
        }
      }

      isSpeaking(text) {
        const player = this.state.player;
        return (player.phase === 'loading' || player.phase === 'playing') && player.text === normalizeSpace(text);
      }

      dispose() {
        this.disposed = true;
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastTimer = null;
        if (this.cardAbort) {
          this.cardAbort.abort();
          this.cardAbort = null;
        }
        this.audioSeq += 1;
        this.releaseAudio();
        this.listeners.clear();
      }
    }

    const controller = new WordbookController();

    function useController() {
      return useSyncExternalStore(controller.subscribe, controller.getState, controller.getState);
    }

    /* ---------------------------------------------------------------------
     * Overlay: right-click menu, contextual translation card, playback pill
     * ------------------------------------------------------------------- */

    function formatCardTime(iso) {
      const date = new Date(iso);
      if (!Number.isFinite(date.getTime())) return '';
      return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
      }).format(date).replace(/\//g, '-');
    }

    function MenuIcon({ children }) {
      return h('span', { className: 'wb-menu-icon' }, children);
    }

    function SelectionMenu({ menu }) {
      const width = Math.min(MENU_WIDTH, window.innerWidth - 16);
      let top = menu.y + 8;
      if (top + MENU_HEIGHT > window.innerHeight - 8) top = menu.y - MENU_HEIGHT - 8;
      top = clamp(top, 8, Math.max(8, window.innerHeight - MENU_HEIGHT - 8));
      const left = clamp(menu.x, 8, Math.max(8, window.innerWidth - width - 8));
      const player = controller.state.player;
      const busy = (player.phase === 'loading' || player.phase === 'playing') && player.text === normalizeSpace(menu.text);
      const preview = menu.text.length > 32 ? `${menu.text.slice(0, 32)}…` : menu.text;
      const handleMenuKeys = event => {
        const items = [...event.currentTarget.querySelectorAll('[role="menuitem"]')];
        if (items.length === 0) return;
        const current = items.indexOf(document.activeElement);
        let next = current;
        if (event.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % items.length;
        else if (event.key === 'ArrowUp') next = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = items.length - 1;
        else return;
        event.preventDefault();
        items[next]?.focus();
      };
      return h('div', {
        className: 'wb-menu',
        role: 'menu',
        'aria-label': '选词操作',
        'data-dsh-wordbook-ui': '',
        'data-wb-menu': '',
        style: { left: `${left}px`, top: `${top}px`, width: `${width}px` },
        onContextMenu: event => event.preventDefault(),
        onKeyDown: handleMenuKeys,
      }, [
        h('div', { className: 'wb-menu-preview', key: 'preview', title: menu.text }, preview),
        h('button', {
          key: 'speak', type: 'button', role: 'menuitem', className: 'wb-menu-item', autoFocus: true,
          'data-wb-action': 'menu-speak',
          onClick: () => { controller.closeMenu({ restoreFocus: false }); void controller.speak(menu.text); },
        }, [
          h(MenuIcon, { key: 'icon' }, busy ? h(StopIcon) : h(SpeakerIcon)),
          h('span', { className: 'wb-menu-label', key: 'label' }, busy ? '停止朗读' : '朗读'),
        ]),
        h('button', {
          key: 'translate', type: 'button', role: 'menuitem', className: 'wb-menu-item',
          'data-wb-action': 'menu-translate', onClick: () => controller.openTranslationFromMenu(),
        }, [
          h(MenuIcon, { key: 'icon' }, h(TranslateIcon)),
          h('span', { className: 'wb-menu-label', key: 'label' }, '翻译（结合原文）'),
        ]),
        h('button', {
          key: 'add', type: 'button', role: 'menuitem', className: 'wb-menu-item',
          'data-wb-action': 'menu-add', onClick: () => { void controller.addFromMenu(); },
        }, [
          h(MenuIcon, { key: 'icon' }, h(BookmarkPlusIcon)),
          h('span', { className: 'wb-menu-label', key: 'label' }, '入库（词汇库）'),
        ]),
      ]);
    }

    function TranslationCard({ card }) {
      const width = Math.min(CARD_WIDTH, Math.max(280, window.innerWidth - 16));
      const left = clamp(card.x - 14, 8, Math.max(8, window.innerWidth - width - 8));
      const preferredHeight = Math.min(560, Math.max(240, window.innerHeight - 24));
      const top = clamp(card.y + 14, 8, Math.max(8, window.innerHeight - preferredHeight - 8));
      const maxHeight = Math.max(160, window.innerHeight - top - 12);
      const isDuplicate = card.status === 'duplicate';
      const speakText = isDuplicate ? (card.existing?.term || card.text) : card.text;
      const speaking = controller.isSpeaking(speakText);
      const close = () => controller.closeCard();
      let body;
      if (card.status === 'loading') {
        body = h('div', { className: 'wb-card-loading', key: 'loading', role: 'status' }, [
          h('span', { className: 'wb-spinner', key: 'spinner' }),
          h('span', { key: 'text' }, '正在结合原文语境生成释义…'),
        ]);
      } else if (card.status === 'error') {
        body = h(React.Fragment, { key: 'error' }, [
          h('div', { className: 'wb-card-error', key: 'message', role: 'alert' }, [
            h(AlertIcon, { key: 'icon' }),
            h('span', { key: 'text' }, card.error || '翻译失败，请稍后重试。'),
          ]),
          h('div', { className: 'wb-card-footer', key: 'actions' }, [
            h('button', { type: 'button', className: 'wb-btn wb-btn-primary', onClick: () => controller.retryCard(), key: 'retry' }, '重试'),
            h('button', { type: 'button', className: 'wb-btn', onClick: close, key: 'close' }, '关闭'),
          ]),
        ]);
      } else if (isDuplicate) {
        const existing = card.existing || {};
        body = h(React.Fragment, { key: 'duplicate' }, [
          h('p', { className: 'wb-card-duplicate-copy', key: 'copy' },
            '这个词条已在词汇库中。本次不会重复添加，也不会覆盖已有的人工修订。'),
          h('div', { className: 'wb-card-block', key: 'existing' }, [
            h('div', { className: 'wb-card-caption', key: 'caption' }, '已有释义'),
            h('p', { className: 'wb-card-primary', key: 'translation' }, existing.translation || '（暂无）'),
          ]),
          existing.generalMeaning ? h('div', { className: 'wb-card-block', key: 'general' }, [
            h('div', { className: 'wb-card-caption' }, '常用释义'),
            h('p', { className: 'wb-card-copy secondary' }, existing.generalMeaning),
          ]) : null,
          existing.note ? h('div', { className: 'wb-card-block', key: 'note' }, [
            h('div', { className: 'wb-card-caption' }, '语境说明'),
            h('p', { className: 'wb-card-note' }, existing.note),
          ]) : null,
          existing.context ? h('details', { className: 'wb-card-context', key: 'context' }, [
            h('summary', { key: 'summary' }, '查看已保存的原文语境'),
            h('blockquote', { key: 'body' }, existing.context),
          ]) : null,
          existing.updatedAt ? h('p', { className: 'wb-card-meta', key: 'time' },
            `最近保存于 ${formatCardTime(existing.updatedAt)}${existing.partOfSpeech ? ` · 词性：${existing.partOfSpeech}` : ''}`) : null,
          h('div', { className: 'wb-card-footer', key: 'actions' }, [
            h('button', {
              type: 'button', className: `wb-btn ${speaking ? 'wb-btn-stop' : 'wb-btn-read'}`, key: 'read',
              'data-wb-action': 'card-speak', onClick: () => { void controller.speak(speakText); },
            }, [
              speaking ? h(StopIcon, { key: 'icon' }) : h(SpeakerIcon, { key: 'icon' }),
              h('span', { key: 'label' }, speaking ? '停止朗读' : '朗读原文'),
            ]),
            h('span', { className: 'wb-spacer', key: 'spacer' }),
            h('button', {
              type: 'button', className: 'wb-btn wb-btn-primary', key: 'go', 'data-wb-action': 'card-open-library',
              onClick: () => controller.goToLibrary(),
            }, '去词汇库修改'),
          ]),
        ]);
      } else {
        body = h(React.Fragment, { key: 'success' }, [
          h('p', { className: 'wb-card-primary', key: 'translation' }, card.translation),
          card.partOfSpeech ? h('div', { className: 'wb-card-block', key: 'pos' }, [
            h('div', { className: 'wb-card-caption' }, '词性（此语境）'),
            h('p', { className: 'wb-card-copy' }, card.partOfSpeech),
          ]) : null,
          card.generalMeaning ? h('div', { className: 'wb-card-block', key: 'general' }, [
            h('div', { className: 'wb-card-caption' }, '常用释义'),
            h('p', { className: 'wb-card-copy secondary' }, card.generalMeaning),
          ]) : null,
          card.note ? h('div', { className: 'wb-card-block', key: 'note' }, [
            h('div', { className: 'wb-card-caption' }, '语境说明'),
            h('p', { className: 'wb-card-note' }, card.note),
          ]) : null,
          card.context ? h('details', { className: 'wb-card-context', key: 'context' }, [
            h('summary', { key: 'summary' }, '查看原文语境'),
            h('blockquote', { key: 'body' }, card.context),
          ]) : null,
          card.saveError ? h('div', { className: 'wb-card-error', key: 'save-error', role: 'alert' }, [
            h(AlertIcon, { key: 'icon' }),
            h('span', { key: 'text' }, card.saveError),
          ]) : null,
          h('div', { className: 'wb-card-footer', key: 'actions' }, [
            h('button', {
              type: 'button', className: `wb-btn ${speaking ? 'wb-btn-stop' : 'wb-btn-read'}`, key: 'read',
              'data-wb-action': 'card-speak', onClick: () => { void controller.speak(card.text); },
            }, [
              speaking ? h(StopIcon, { key: 'icon' }) : h(SpeakerIcon, { key: 'icon' }),
              h('span', { key: 'label' }, speaking ? '停止朗读' : '朗读原文'),
            ]),
            h('span', { className: 'wb-spacer', key: 'spacer' }),
            h('button', {
              type: 'button', key: 'save', 'data-wb-action': 'card-add',
              className: `wb-btn ${card.saved ? '' : 'wb-btn-primary'}`, disabled: card.saved || card.saving,
              onClick: () => { void controller.addFromCard(); },
            }, [
              card.saved ? h(CheckIcon, { key: 'icon' }) : card.saving ? h('span', { className: 'wb-spinner wb-spinner-dark', key: 'spinner' }) : h(BookmarkPlusIcon, { key: 'icon' }),
              h('span', { key: 'label' }, card.saved ? '已入库' : card.saving ? '入库中…' : '入库'),
            ]),
          ]),
          h('p', { className: 'wb-card-meta', key: 'meta' },
            card.model?.model ? `释义由当前默认模型 ${card.model.model} 结合原文生成；入库后可人工修正。` : '释义由当前配置的模型结合原文生成；入库后可人工修正。'),
        ]);
      }
      return h('div', {
        className: 'wb-translation-card',
        role: 'dialog',
        'aria-label': isDuplicate ? '词汇库中已有词条' : '语境翻译',
        'aria-live': 'polite',
        'data-dsh-wordbook-ui': '',
        'data-wb-card': '',
        'data-wb-card-status': card.status,
        style: { left: `${left}px`, top: `${top}px`, width: `${width}px`, maxHeight: `${maxHeight}px` },
        onContextMenu: event => event.preventDefault(),
      }, [
        h('div', { className: 'wb-card-head', key: 'head' }, [
          h('span', { className: 'wb-card-kicker', key: 'kicker' }, [
            isDuplicate ? h(BookmarkPlusIcon, { size: 14, key: 'icon' }) : h(TranslateIcon, { size: 14, key: 'icon' }),
            h('span', { key: 'text' }, isDuplicate ? '词汇库中已有' : '语境翻译'),
          ]),
          h('button', {
            type: 'button', className: 'wb-icon-btn', autoFocus: true, 'aria-label': '关闭浮层', title: '关闭', onClick: close, key: 'close',
          }, h(CloseIcon)),
        ]),
        h('h2', { className: 'wb-card-term', key: 'term' }, card.text),
        body,
      ]);
    }

    function StatusStack({ player, toast }) {
      if (player.phase === 'idle' && !toast) return null;
      const nodes = [];
      if (player.phase === 'loading') {
        nodes.push(h('div', { className: 'wb-pill wb-pill-loading', role: 'status', 'aria-live': 'polite', key: 'player' }, [
          h('span', { className: 'wb-spinner', key: 'spinner' }),
          h('span', { className: 'wb-pill-text', key: 'text', title: player.text }, `正在合成朗读：${player.text}`),
          h('button', { type: 'button', className: 'wb-pill-action', onClick: () => controller.stopSpeaking(), key: 'stop' }, '取消'),
        ]));
      } else if (player.phase === 'playing') {
        nodes.push(h('div', { className: 'wb-pill', role: 'status', 'aria-live': 'polite', key: 'player' }, [
          h('span', { className: 'wb-bars', 'aria-hidden': 'true', key: 'bars' }, [h('i', { key: '1' }), h('i', { key: '2' }), h('i', { key: '3' }), h('i', { key: '4' })]),
          h('span', { className: 'wb-pill-text', key: 'text', title: player.text }, `正在朗读：${player.text}`),
          h('button', { type: 'button', className: 'wb-pill-action', onClick: () => controller.stopSpeaking(), key: 'stop' }, '停止'),
        ]));
      } else if (player.phase === 'error') {
        nodes.push(h('div', { className: 'wb-pill wb-pill-error', role: 'alert', key: 'player' }, [
          h(AlertIcon, { key: 'icon' }),
          h('span', { className: 'wb-pill-text', key: 'text' }, player.message || '朗读失败，请稍后再试。'),
          h('button', { type: 'button', className: 'wb-pill-action', onClick: () => controller.stopSpeaking(), key: 'close' }, '关闭'),
        ]));
      }
      if (toast) {
        nodes.push(h('div', {
          className: `wb-toast wb-toast-${toast.tone}`,
          role: toast.tone === 'error' ? 'alert' : 'status',
          'aria-live': toast.tone === 'error' ? 'assertive' : 'polite',
          key: 'toast',
        }, toast.tone === 'busy' ? [
          h('span', { className: 'wb-spinner', key: 'spinner' }),
          h('span', { key: 'text' }, toast.message),
        ] : toast.message));
      }
      return h('div', { className: 'wb-status-stack', key: 'stack' }, nodes);
    }

    function WordbookOverlay() {
      const state = useController();
      return h('div', { className: 'wb-overlay-root', 'data-dsh-wordbook-ui': '' }, [
        state.menu ? h(SelectionMenu, { menu: state.menu, key: `menu-${state.menu.x}-${state.menu.y}` }) : null,
        state.card ? h(TranslationCard, { card: state.card, key: `card-${state.card.id}` }) : null,
        h(StatusStack, { player: state.player, toast: state.toast, key: 'status' }),
      ]);
    }

    /* ---------------------------------------------------------------------
     * Vocabulary library panel
     * ------------------------------------------------------------------- */

    function PanelIcon({ size = 16 }) {
      return h(BookWaveIcon, { size });
    }

    function EmptyState() {
      return h('div', { className: 'wb-empty', 'data-wb-empty': '' }, [
        h('span', { className: 'wb-empty-art', key: 'art' }, h(BookWaveIcon, { size: 30 })),
        h('h2', { className: 'wb-empty-title', key: 'title' }, '词汇库还是空的'),
        h('p', { className: 'wb-empty-text', key: 'text' },
          '在对话回复、代码或侧边栏文件预览中，选中能被鼠标选中的英文单词或短语（扫描图片和纯 Canvas 文字除外），右键选择「朗读」「翻译（结合原文）」或「入库（词汇库）」。首次入库会先根据原文生成中文释义。'),
        h('div', { className: 'wb-steps', key: 'steps' }, [
          h('span', { className: 'wb-step', key: '1' }, '① 用鼠标选中英文'),
          h('span', { className: 'wb-step', key: '2' }, '② 光标处右键'),
          h('span', { className: 'wb-step', key: '3' }, '③ 朗读 / 翻译 / 入库'),
        ]),
      ]);
    }

    function EntryEditor({ item, onCancel, onSaved }) {
      const [draft, setDraft] = useState({
        term: item.term,
        partOfSpeech: item.partOfSpeech || '',
        translation: item.translation || '',
        generalMeaning: item.generalMeaning || '',
        note: item.note || '',
      });
      const [saving, setSaving] = useState(false);
      const [message, setMessage] = useState('');
      const update = (field, value) => {
        setDraft(previous => ({ ...previous, [field]: value }));
        if (message) setMessage('');
      };
      const submit = async event => {
        event.preventDefault();
        if (saving) return;
        if (draft.term.trim() === '') { setMessage('单词或短语不能为空。'); return; }
        if (draft.translation.trim() === '') { setMessage('释义不能为空。'); return; }
        setSaving(true);
        setMessage('');
        try {
          await controller.updateEntry(item.id, draft);
          onSaved();
        } catch (error) {
          setMessage(errorText(error));
        } finally {
          setSaving(false);
        }
      };
      return h('form', { className: 'wb-edit', onSubmit: submit, 'data-wb-edit-form': item.id }, [
        h('div', { className: 'wb-edit-grid', key: 'top' }, [
          h('label', { className: 'wb-field', key: 'term' }, [
            h('span', { key: 'label' }, '单词或短语'),
            h('input', { className: 'wb-input', value: draft.term, disabled: saving, autoFocus: true, onChange: event => update('term', event.target.value), 'aria-label': '单词或短语', key: 'input' }),
          ]),
          h('label', { className: 'wb-field', key: 'pos' }, [
            h('span', { key: 'label' }, '词性（可选）'),
            h('input', { className: 'wb-input', value: draft.partOfSpeech, disabled: saving, onChange: event => update('partOfSpeech', event.target.value), 'aria-label': '词性', key: 'input' }),
          ]),
        ]),
        h('label', { className: 'wb-field', key: 'translation' }, [
          h('span', { key: 'label' }, '中文释义（可人工修正）'),
          h('textarea', { className: 'wb-textarea', rows: 2, value: draft.translation, disabled: saving, onChange: event => update('translation', event.target.value), 'aria-label': '中文释义', key: 'input' }),
        ]),
        h('label', { className: 'wb-field', key: 'general' }, [
          h('span', { key: 'label' }, '常用释义（可选）'),
          h('textarea', { className: 'wb-textarea', rows: 2, value: draft.generalMeaning, disabled: saving, onChange: event => update('generalMeaning', event.target.value), 'aria-label': '常用释义', key: 'input' }),
        ]),
        h('label', { className: 'wb-field', key: 'note' }, [
          h('span', { key: 'label' }, '语境说明（可选）'),
          h('textarea', { className: 'wb-textarea', rows: 2, value: draft.note, disabled: saving, onChange: event => update('note', event.target.value), 'aria-label': '语境说明', key: 'input' }),
        ]),
        h('div', { className: 'wb-edit-actions', key: 'actions' }, [
          h('p', { className: 'wb-edit-message', role: 'alert', key: 'message' }, message),
          h('button', { type: 'button', className: 'wb-btn', disabled: saving, onClick: onCancel, key: 'cancel' }, '取消'),
          h('button', { type: 'submit', className: 'wb-btn wb-btn-primary', disabled: saving, 'data-wb-action': 'save-edit', key: 'save' }, [
            saving ? h('span', { className: 'wb-spinner wb-spinner-dark', key: 'spinner' }) : null,
            h('span', { key: 'label' }, saving ? '保存中…' : '保存修订'),
          ]),
        ]),
      ]);
    }

    function VocabEntry({ item, onEdit, isEditing, onCancelEdit, onSaved, deleteArmed, onArmDelete, onDelete, deleting }) {
      const speaking = controller.isSpeaking(item.term);
      const createdLabel = formatCardTime(item.createdAt);
      const revised = item.updatedAt && item.updatedAt !== item.createdAt;
      return h('article', { className: 'wb-card-item', 'data-word-id': item.id, key: item.id }, [
        h('div', { className: 'wb-item-top', key: 'top' }, [
          h('div', { className: 'wb-word-wrap', key: 'word' }, [
            h('h2', { className: 'wb-word', key: 'term' }, item.term),
            item.partOfSpeech ? h('span', { className: 'wb-pos', key: 'pos' }, item.partOfSpeech) : null,
          ]),
          h('div', { className: 'wb-saved-meta', key: 'meta' }, [
            h('span', { key: 'time', title: item.createdAt }, `入库于 ${createdLabel}`),
            revised ? h('span', { className: 'wb-revised', key: 'revised', title: item.updatedAt }, '已修订') : null,
          ]),
        ]),
        isEditing ? h(EntryEditor, { item, onCancel: onCancelEdit, onSaved, key: `edit-${item.id}` }) : h(React.Fragment, null, [
          h('div', { className: 'wb-meaning', key: 'meaning' }, [
            h('div', { className: 'wb-meaning-label', key: 'label' }, '语境释义'),
            h('div', { className: 'wb-meaning-text', key: 'text' }, item.translation),
            item.generalMeaning ? h('div', { className: 'wb-general', key: 'general' }, [h('strong', { key: 'label' }, '常用'), h('span', { key: 'text' }, item.generalMeaning)]) : null,
            item.note ? h('div', { className: 'wb-note', key: 'note' }, item.note) : null,
          ]),
          item.context ? h('details', { className: 'wb-context', key: 'context' }, [
            h('summary', { key: 'summary' }, '原文语境'),
            h('blockquote', { key: 'body' }, item.context),
          ]) : null,
          h('div', { className: 'wb-item-actions', key: 'actions' }, [
            h('button', {
              type: 'button', key: 'speak', 'data-wb-action': 'item-speak',
              className: `wb-btn ${speaking ? 'wb-btn-stop' : 'wb-btn-read'}`,
              'aria-label': speaking ? `停止朗读 ${item.term}` : `朗读 ${item.term}`,
              onClick: () => { void controller.speak(item.term); },
            }, [
              speaking ? h(StopIcon, { key: 'icon' }) : h(SpeakerIcon, { key: 'icon' }),
              h('span', { key: 'label' }, speaking ? '停止' : '朗读'),
            ]),
            h('button', {
              type: 'button', key: 'edit', className: 'wb-btn wb-btn-quiet', 'data-wb-action': 'edit-item',
              'aria-label': `编辑 ${item.term}`, onClick: () => onEdit(item.id),
            }, [h(EditIcon, { key: 'icon' }), h('span', { key: 'label' }, '人工修正')]),
            h('span', { className: 'wb-spacer', key: 'spacer' }),
            h('button', {
              type: 'button', key: 'delete', 'data-wb-action': 'delete-item',
              className: `wb-btn ${deleteArmed ? 'wb-btn-danger' : 'wb-btn-quiet'}`,
              disabled: deleting, 'aria-label': deleteArmed ? `确认删除 ${item.term}` : `删除 ${item.term}`,
              onClick: () => { if (deleteArmed) onDelete(item.id); else onArmDelete(item.id); },
            }, deleting ? '删除中…' : deleteArmed ? '确认删除' : [h(TrashIcon, { key: 'icon' }), h('span', { key: 'label' }, '删除')]),
          ]),
        ]),
      ]);
    }

    function WordbookPage() {
      const state = useController();
      const vocab = state.vocab;
      const [query, setQuery] = useState('');
      const [sort, setSort] = useState('newest');
      const [editingId, setEditingId] = useState(null);
      const [deleteArmedId, setDeleteArmedId] = useState(null);
      const [deletingId, setDeletingId] = useState(null);

      useEffect(() => {
        controller.ensureVocabLoaded();
      }, []);

      const q = query.trim().toLowerCase();
      let visible = vocab.items.filter(item => {
        if (q === '') return true;
        return [item.term, item.translation, item.generalMeaning, item.partOfSpeech, item.note, item.context]
          .some(value => typeof value === 'string' && value.toLowerCase().includes(q));
      });
      visible = visible.slice().sort((a, b) => {
        if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
        if (sort === 'az') return a.term.localeCompare(b.term, 'en', { sensitivity: 'base' });
        return b.createdAt.localeCompare(a.createdAt);
      });

      const status = vocab.status;
      const tts = status?.tts;
      const model = status?.model;
      const ttsReady = tts?.ready === true;
      const ttsLabel = ttsReady
        ? `内置朗读就绪 · ${tts.voice || '默认音色'}`
        : tts ? `朗读未就绪${tts.message ? `：${tts.message}` : ''}` : '正在检查内置朗读…';
      const modelLabel = model?.model ? `释义模型 · ${model.model}` : (status ? '未检测到默认模型' : '正在检查默认模型…');

      const startDelete = id => {
        if (deleteArmedId === id) return;
        setDeleteArmedId(id);
      };
      const deleteEntry = async id => {
        setDeleteArmedId(null);
        setDeletingId(id);
        try {
          await controller.deleteEntry(id);
          if (editingId === id) setEditingId(null);
        } catch {
          // The controller already showed the reason in the overlay toast.
        } finally {
          setDeletingId(null);
        }
      };
      const onSaved = () => {
        setEditingId(null);
        setDeleteArmedId(null);
      };

      let content;
      if (vocab.loading && vocab.items.length === 0) {
        content = h('div', { className: 'wb-loading', key: 'loading' }, [
          h('div', { className: 'wb-loading-text', role: 'status' }, [h('span', { className: 'wb-spinner', key: 'spinner' }), h('span', { key: 'text' }, '正在读取词汇库…')]),
        ]);
      } else if (vocab.error && vocab.items.length === 0) {
        // The error banner above owns this state. Do not also claim the
        // library is empty: an unreadable store is not evidence of no entries.
        content = null;
      } else if (vocab.loaded && vocab.items.length === 0 && !vocab.error) {
        content = h(EmptyState, { key: 'empty' });
      } else if (vocab.loaded && visible.length === 0) {
        content = h('div', { className: 'wb-no-matches', key: 'no-matches' },
          '没有匹配的词条。试试更短的关键词，或清空搜索框。');
      } else {
        content = h('div', { className: 'wb-list', key: 'list' },
          visible.map(item => h(VocabEntry, {
            key: item.id,
            item,
            isEditing: editingId === item.id,
            onEdit: id => { setEditingId(id); setDeleteArmedId(null); },
            onCancelEdit: () => setEditingId(null),
            onSaved,
            deleteArmed: deleteArmedId === item.id,
            onArmDelete: startDelete,
            onDelete: id => { void deleteEntry(id); },
            deleting: deletingId === item.id,
          })));
      }

      return h('div', { className: 'wb-page', 'data-dsh-wordbook-ui': '', 'data-wb-page': '' }, [
        h('div', { className: 'wb-page-inner', key: 'inner' }, [
          h('header', { className: 'wb-header', key: 'header' }, [
            h('div', { className: 'wb-title-row', key: 'title-row' }, [
              h('span', { className: 'wb-title-icon', key: 'icon' }, h(BookWaveIcon, { size: 19 })),
              h('h1', { className: 'wb-title', key: 'title' }, '词汇库'),
              h('span', { className: 'wb-count', key: 'count' }, `${vocab.items.length} 个词条`),
            ]),
            h('p', { className: 'wb-intro', key: 'intro' }, '把阅读中遇到的英文词收进来，随时听发音、看语境释义、修订自己的记忆。'),
            h('div', { className: 'wb-capabilities', key: 'capabilities' }, [
              h('span', {
                className: `wb-chip ${ttsReady ? 'wb-chip-ready' : 'wb-chip-warn'}`, key: 'tts', title: tts?.message || tts?.providerName || '',
              }, [h('span', { className: 'wb-dot', key: 'dot' }), h('span', { className: 'wb-chip-text', key: 'text' }, ttsLabel)]),
              h('span', { className: 'wb-chip wb-chip-brand', key: 'model', title: model?.provider || '' }, [
                h('span', { className: 'wb-dot', key: 'dot' }),
                h('span', { className: 'wb-chip-text', key: 'text' }, modelLabel),
              ]),
              h('span', { className: 'wb-chip', key: 'storage', title: '词条数据只保存在这台电脑的 DSH 数据目录。' }, '仅本机保存'),
            ]),
          ]),
          h('div', { className: 'wb-toolbar', key: 'toolbar' }, [
            h('label', { className: 'wb-search', key: 'search' }, [
              h('span', { className: 'wb-search-icon', key: 'icon' }, h(SearchIcon)),
              h('input', {
                className: 'wb-input', type: 'search', value: query, placeholder: '搜索单词、释义或语境…',
                'aria-label': '搜索词汇库', 'data-wb-action': 'search', onChange: event => setQuery(event.target.value), key: 'input',
              }),
            ]),
            h('select', {
              className: 'wb-select', 'aria-label': '排序方式', value: sort,
              onChange: event => setSort(event.target.value), key: 'sort',
            }, [
              h('option', { value: 'newest', key: 'newest' }, '最新入库'),
              h('option', { value: 'oldest', key: 'oldest' }, '最早入库'),
              h('option', { value: 'az', key: 'az' }, '按字母 A–Z'),
            ]),
            h('button', {
              type: 'button', className: 'wb-btn', key: 'refresh', 'data-wb-action': 'refresh',
              disabled: vocab.loading, onClick: () => { void controller.refreshVocab(); },
            }, [
              vocab.loading ? h('span', { className: 'wb-spinner', key: 'spinner' }) : h(RefreshIcon, { key: 'icon' }),
              h('span', { key: 'label' }, '刷新'),
            ]),
          ]),
          vocab.error ? h('div', { className: 'wb-banner-error', role: 'alert', key: 'error' }, [
            h('span', { key: 'text' }, `${vocab.items.length > 0 ? '刷新失败，当前显示上次读取的数据：' : '读取词汇库失败：'}${vocab.error}`),
            h('button', { type: 'button', className: 'wb-btn', onClick: () => { void controller.refreshVocab(); }, key: 'retry' }, '重试'),
          ]) : null,
          content,
          h('p', { className: 'wb-footnote', key: 'footnote' },
            '词条只保存在本机。朗读与翻译时，所选文字及附近原文会发送给当前配置的 DSH 语音与模型服务；不会写入对话记录。删除词条前需要再次确认。'),
        ]),
      ]);
    }

    /* ---------------------------------------------------------------------
     * Activation
     * ------------------------------------------------------------------- */

    function installDocumentListeners() {
      const onContextMenu = event => {
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest?.('[data-dsh-wordbook-ui], input, textarea, [contenteditable=""], [contenteditable="true"], [role="textbox"]')) return;
        const info = readSelection(event);
        if (!info) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        controller.openMenu(info);
      };
      const onPointerDown = event => {
        if (!controller.state.menu) return;
        const target = event.target instanceof Element ? event.target : null;
        if (!target?.closest?.('[data-wb-menu]')) {
          // A right-click may immediately open a menu at the new selection;
          // do not restore focus over that menu's auto-focused first item.
          controller.closeMenu({ restoreFocus: event.button !== 2 });
        }
      };
      const onKeyDown = event => {
        if (event.key !== 'Escape') return;
        if (controller.state.menu) {
          controller.closeMenu();
        } else if (controller.state.card) {
          controller.closeCard();
        }
      };
      const onScroll = () => controller.closeMenu({ restoreFocus: false });
      const onResize = () => controller.closeMenu({ restoreFocus: false });
      const onBlur = () => controller.closeMenu({ restoreFocus: false });
      document.addEventListener('contextmenu', onContextMenu, true);
      document.addEventListener('pointerdown', onPointerDown, true);
      document.addEventListener('keydown', onKeyDown, true);
      document.addEventListener('scroll', onScroll, true);
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('blur', onBlur);
      return () => {
        document.removeEventListener('contextmenu', onContextMenu, true);
        document.removeEventListener('pointerdown', onPointerDown, true);
        document.removeEventListener('keydown', onKeyDown, true);
        document.removeEventListener('scroll', onScroll, true);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('blur', onBlur);
      };
    }

    function apply(ctx) {
      try {
        const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined;
        if (layout && typeof layout.selectPanel === 'function') {
          controller.openLibraryHandler = () => { layout.selectPanel('wordbook'); };
        }
      } catch { /* the duplicate notice still closes cleanly without navigation */ }
      ctx.effect(() => {
        const style = document.createElement('style');
        style.id = `${PLUGIN_ID}-style`;
        style.textContent = CSS;
        document.head.appendChild(style);
        return () => { style.remove(); };
      }, 'dsh-wordbook: styles');
      ctx.effect(() => () => { controller.dispose(); }, 'dsh-wordbook: controller');
      ctx.effect(() => installDocumentListeners(), 'dsh-wordbook: selection listeners');

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: 'wordbook',
        order: 1,
        label: '词汇库',
      }, PanelIcon));

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: 'wordbook',
      }, WordbookPage));

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'wordbook-overlay',
        order: 40,
      }, WordbookOverlay));
    }

    return {
      inject: ['slots'],
      apply,
      __test: { normalizeSpace, clipContext, formatCardTime, controller },
    };
  },
});
