// The full question bank: the imported CSV bank (questions.json, generated) plus the extra
// game-side questions (questions-extra.json, AI-written drafts, edited by hand).
import type { Question, QuestionFile } from '../core/types.ts';
import questionFile from './questions.json';
import extraFile from './questions-extra.json';

export const CSV_BANK = (questionFile as unknown as QuestionFile).questions;
export const EXTRA_BANK = (extraFile as unknown as QuestionFile).questions;
export const BANK: readonly Question[] = [...CSV_BANK, ...EXTRA_BANK];
