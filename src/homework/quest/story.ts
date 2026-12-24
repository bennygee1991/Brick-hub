/**
 * A round of story Quests: three of them (two for Year R), each told by one of
 * the region's friends and solved a step at a time. The steps go through the
 * ordinary round, so clues, second tries, scoring and the train ticket are the
 * same as everywhere else. Here is only the story card, the step cards, and
 * remembering the place when a child leaves half-way.
 */
import { progressFor, touchProgress, type Child, type Progress } from '../../family/family';
import { h, htmlEl } from '../../ui/dom';
import { confettiBurst } from '../celebrate';
import { seeded, type Question } from '../questions';
import type { RoundSource, RoundSummary, StoryBoard } from '../round';
import { play } from '../skins/skin';
import { speak } from '../speech';
import { visualSvg } from '../visuals';
import type { Track } from '../worlds/world';
import { friendActor } from './actors';
import { cardPics, tickPic } from './blender';
import { FRIENDS } from './friends';
import type { Actor } from '../worlds/world';
import type { QuestStory, QuestTemplate, Step } from './questKit';
import { QUESTS_3 } from './quests3';
import { QUESTS_R } from './questsR';

export const QUESTS: QuestTemplate[] = [...QUESTS_R, ...QUESTS_3];
export const questsFor = (region: string, track: Track): QuestTemplate[] => QUESTS.filter((t) => t.region === region && t.track === track);
/** How many Quests make a round. */
export const QUEST_ROUND: Record<Track, number> = { R: 2, '3': 3 };

export type SavedQuest = NonNullable<Progress['questInProgress']>;
/** The Quest a child left half-way, if it is still one of this map's. */
export function savedQuest(c: Child, track: Track): { save: SavedQuest; template: QuestTemplate } | null {
  const save = progressFor(c.key).questInProgress, template = save && QUESTS.find((t) => t.id === save.templateId && t.track === track);
  return save && template ? { save, template } : null;
}

const TICK = `<svg viewBox="0 0 32 32" class="mq-tick" aria-hidden="true">${tickPic('<path d="M5 18l7 8L27 6" fill="none" stroke="#5DB143" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>')}</svg>`;

type Look = Pick<RoundSource, 'colour' | 'icon' | 'cls'>;
export interface Telling {
  name: string;
  /** Which place it is at. */
  place: string;
  /** Written over the story: which Quest, or which stop. */
  heading(quest: number): string;
  /** Steps of the first story that are done already. */
  skip?: number;
  /** Someone else reads the story out, so the app only asks the questions. */
  readByHand?: boolean;
  /** After every answer. `next`: the step to come, or none after the last. */
  answered?(firstTry: boolean, next: { quest: number; step: number } | undefined): void;
}

/** Story Quests, one after another, as the questions of one round. */
export function storySource(quests: { template: QuestTemplate; seed: number }[], look: Look, o: Telling): RoundSource {
  const plan = quests.map(({ template, seed }) => { const story = template.intro(seeded(seed)); return { template, story, steps: [...story.steps, story.final] }; });
  const flat = plan.flatMap((p, i) => p.steps.map((_, step) => ({ quest: i, step }))).slice(Math.min(o.skip ?? 0, plan[0].steps.length - 1));

  let top: HTMLElement, cards: HTMLElement, showing = -1, pal: Actor | null = null;
  /** A right answer writes itself on the card: the picture if it was one, otherwise the words. */
  const fill = (el: Element, s: Step, how: 'tick' | 'told') => {
    const k = s.q.choiceVisuals ? s.q.choices!.indexOf(s.q.answer) : -1;
    el.classList.add('filled');
    el.querySelector('.mq-value')!.replaceChildren(...(how === 'tick' ? [htmlEl(TICK)] : []), k >= 0 ? htmlEl(visualSvg(s.q.choiceVisuals![k])) : h('b', {}, s.q.answer));
  };
  const story: StoryBoard = {
    mount(main) {
      top = h('button', { class: 'mq-story', type: 'button' }); cards = h('div', { class: 'mq-steps' });
      top.addEventListener('click', () => { if (showing >= 0) speak(plan[showing].story.say); });
      cardPics(main);
      main.classList.add('has-story'); main.prepend(top); main.append(cards);
    },
    question(i) {
      const { quest, step } = flat[i], p = plan[quest], f = p.template.friend;
      if (quest !== showing) {
        showing = quest;
        top.setAttribute('aria-label', `Hear the story again. ${p.story.say}`);
        pal = friendActor(f, { voice: true, still: true });
        top.replaceChildren(pal.el, h('span', {}, h('small', {}, `${FRIENDS[f].name} · ${o.heading(quest)}`), h('span', {}, p.story.say)));
        cards.replaceChildren(...p.steps.map((s, k) => h('div', { class: 'mq-step' }, h('small', {}, k === p.steps.length - 1 ? 'Last step' : `Step ${k + 1}`), h('span', { class: 'mq-card' }, s.card), h('span', { class: 'mq-value' }))));
        p.steps.slice(0, step).forEach((s, k) => fill(cards.children[k], s, 'tick'));
        play(top, [{ transform: 'translateY(-12px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300);
      }
      // Long words (Wednesday, triangular prism) go one under another
      const words = p.steps[step].q.choices?.some((x) => x.split(/[ -]/).some((w) => w.length > 6)) && !p.steps[step].q.choiceVisuals;
      top.parentElement!.classList.toggle('words', !!words);
      [...cards.children].forEach((e, k) => e.classList.toggle('now', k === step));
    },
    done(i, firstTry, told) {
      const { quest, step } = flat[i], p = plan[quest], el = cards.children[step];
      fill(el, p.steps[step], told ? 'told' : 'tick');
      play(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], 300);
      if (step === p.steps.length - 1 && !told) {
        confettiBurst(top.closest<HTMLElement>('.hw-round')!, { amount: 40 });
        pal?.act('react');
      }
      o.answered?.(firstTry, flat[i + 1]);
    },
  };

  return {
    ...look, name: o.name, total: flat.length, guided: true, place: o.place, story,
    next(i): Question {
      const { quest, step } = flat[i], p = plan[quest], q = p.steps[step].q;
      // The story is told before its first question, and when a child comes back to it
      const tell = !o.readByHand && (i === 0 || flat[i - 1].quest !== quest);
      return { ...q, ask: q.ask ?? q.say, say: tell ? `${p.story.say} ${q.say}` : q.say, visual: q.visual ?? p.story.picture };
    },
  };
}

/** A round of Quests at one place, carrying on from a half-finished one. */
export function questRound(c: Child, region: { id: string; name: string }, track: Track, look: Look): { source: RoundSource; finish(sum: RoundSummary): RoundSummary } {
  const mine = savedQuest(c, track), from = mine?.template.region === region.id ? mine : null, size = QUEST_ROUND[track];
  const first = from?.save.at ?? 0;
  /** Right so far, and how many steps, from before the child left. */
  let right = from?.save.right ?? 0, asked = from?.save.asked ?? 0;
  const before = { right, asked };
  const others = questsFor(region.id, track).filter((t) => t !== from?.template).sort(() => Math.random() - 0.5);
  const plan = Array.from({ length: size - first }, (_, i) => (i === 0 && from ? { template: from.template, seed: from.save.seed } : { template: others.pop()!, seed: Math.floor(Math.random() * 2 ** 31) }));
  return {
    source: storySource(plan, look, {
      name: `${region.name}: Quest`, place: region.id, skip: from?.save.step, heading: (k) => `Quest ${first + k + 1} of ${size}`,
      // Where to carry on from, kept after every answer so closing the app is as safe as the cross
      answered(firstTry, next) {
        const p = progressFor(c.key);
        asked++; if (firstTry) right++;
        if (next) p.questInProgress = { templateId: plan[next.quest].template.id, seed: plan[next.quest].seed, step: next.step, at: first + next.quest, right, asked }; else delete p.questInProgress;
        touchProgress(c.key);
      },
    }),
    finish: (sum) => ({ ...sum, right: sum.right + before.right, total: (sum.total ?? 0) + before.asked }),
  };
}
export type { QuestStory };
