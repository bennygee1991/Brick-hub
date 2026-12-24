/** Everything Dream House says. Each line is shown and spoken, so keep them to twelve words or fewer. */
export const LINES = {
  welcome: () => 'Welcome home! Tap the big paintbrush to decorate.',
  offer: (name: string) => `The ${name}! Want to decorate?`,
  attic: () => 'The attic is still being built. Come back soon!',
  decorate: () => 'Drag a toy into your room.',
  full: () => 'This room is very full! Try another room.',
  empty: () => 'Pop something in your house first!',
  visitWelcome: (name: string) => `Welcome to ${name}'s house! Come in and play.`,
  visitEmpty: (name: string) => `${name} hasn't decorated yet. Maybe soon!`,
} as const;
export type LineId = keyof typeof LINES;
export const line = (id: LineId, name = ''): string => LINES[id](name);
