// On a restored Safari tab, traversing to the original entry can stall before even firing
// `navigate`. Roam queues every later sheet and link behind that commit (earendil-works/pi#13390).
export function guardRestoredSheet() {
  const { navigation, history } = window;
  const activation = navigation?.activation;
  if (activation?.navigationType !== "traverse" || navigation.entries()[0]?.key !== activation.entry.key) return;

  const original = navigation.traverseTo;
  const restore = () => {
    if (navigation.traverseTo !== traverse) return;
    navigation.traverseTo = original;
  };
  const traverse: Navigation["traverseTo"] = (key, options) => {
    const sheet = navigation.currentEntry;
    if (key !== activation.entry.key || !sheet || history.state?.roamSheet?.base !== key) {
      return original.call(navigation, key, options);
    }
    const base = navigation.entries()[sheet.index - 1];
    const result = original.call(navigation, key, options);
    const commit = result.committed;
    if (base?.key !== key || !base.sameDocument || base.url !== sheet.url || !commit) return result;
    restore();

    const committed = new Promise<NavigationHistoryEntry>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new DOMException("Sheet traversal stalled", "AbortError"));
        // Keep the current screen, minus the closed sheet. A second Back could skip a page.
        if (navigation.currentEntry === sheet && history.state?.roamSheet?.base === key) {
          const { roamSheet: _marker, ...state } = history.state;
          history.replaceState(state, "");
        }
      }, 1000);
      commit.then(resolve, reject).finally(() => clearTimeout(timer));
    });
    return { ...result, committed };
  };
  navigation.traverseTo = traverse;
  return restore;
}
