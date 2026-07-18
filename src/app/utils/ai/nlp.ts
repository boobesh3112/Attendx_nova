const sendMessage = useCallback(async (text: string) => {
  if (!text.trim() || typing) return;
  sounds.playClick();
  haptics.light();

  // ✅ Capture history BEFORE adding new message
  const historySnapshot = [...messages];

  const userMsg: Message = {
    id: Math.random().toString(36).slice(2),
    role: "user",
    text: text.trim(),
    timestamp: new Date(),
  };

  setMessages((prev) => [...prev, userMsg]);
  setInput("");
  setTyping(true);

  try {
    const { text: botText, actions: rawActions } = await askClaude(
      text.trim(),
      historySnapshot
    );

    const actions = rawActions.map((a) => ({
      label: a.label,
      fn: () => navigate(a.path),
    }));

    setTyping(false);
    addMessage({ role: "bot", text: botText, actions });

    // Auto navigate for explicit navigation commands
    if (
      rawActions.length === 1 &&
      /^(go to|navigate to|open|take me to)\s/i.test(text.trim())
    ) {
      setTimeout(() => navigate(rawActions[0].path), 1000);
    }
  } catch {
    setTyping(false);
    addMessage({
      role: "bot",
      text: "⚠️ Something went wrong. Please try again.",
      actions: [],
    });
  }
}, [typing, navigate, addMessage, messages]);
