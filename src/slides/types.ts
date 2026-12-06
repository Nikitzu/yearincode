import type { SlideData } from '../story.js';

export interface Slide {
  id: string;
  dark: boolean;
  html(d: SlideData): string;
  browserSeekBody: string;
}
