// Open the side panel on toolbar click (Chrome). Firefox uses sidebar_action.
try {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true });
} catch (e) {}
