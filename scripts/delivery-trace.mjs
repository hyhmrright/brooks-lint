// Transport telemetry only. A final message still needs strict validation.
// Never recover text from calculator commands or intermediate messages.
export function deliveryTrace(events) {
  const starts = events.filter(e => e.type === 'turn.started');
  const ends = events.filter(e => e.type === 'turn.completed' || e.type === 'turn.failed');
  if (starts.length !== 1 || ends.length !== 1 || ends[0] !== events.at(-1))
    throw new Error('Expected one closed turn');

  let attempts = 0, successfulCommands = 0, finals = 0;
  for (const event of events) {
    if (event === starts[0]) break;
    if (event.type === 'item.completed') throw new Error('Item before turn');
  }
  for (const { type, item } of events) {
    if (type !== 'item.completed') continue;
    if (item.type === 'command_execution' && item.command.includes('--joint')) {
      attempts++;
      if (item.exit_code === 0) successfulCommands++;
    }
    if (item.type === 'agent_message' && item.phase === 'final_answer' && item.text.trim()) finals++;
  }
  const failed = ends[0].type === 'turn.failed';
  return { failed, attempts, successfulCommands, finals, delivered: !failed && finals === 1 };
}
