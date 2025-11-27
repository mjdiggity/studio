
'use server';
/**
 * @fileOverview A flow for parsing schedule data from raw text.
 *
 * - parseSchedule - A function that handles parsing text into schedule items.
 * - ParseScheduleInput - The input type for the parseSchedule function.
 * - ParseScheduleOutput - The return type for the parseSchedule function.
 */

import { ai } from '@/ai/genkit';
import { ScheduleItem } from '@/lib/types';
import { z } from 'genkit';


const ScheduleItemSchema = z.object({
    name: z.string().describe('The name of the task.'),
    startDate: z.string().describe('The start date of the task in YYYY-MM-DD format.'),
    finishDate: z.string().describe('The finish date of the task in YYYY-MM-DD format.'),
});

const ParseScheduleInputSchema = z.object({
  scheduleText: z.string().describe('The raw text content from a project schedule file.'),
});
export type ParseScheduleInput = z.infer<typeof ParseScheduleInputSchema>;

const ParseScheduleOutputSchema = z.object({
  tasks: z.array(ScheduleItemSchema).describe('The array of parsed schedule tasks.'),
});
export type ParseScheduleOutput = z.infer<typeof ParseScheduleOutputSchema>;


export async function parseSchedule(input: ParseScheduleInput): Promise<ParseScheduleOutput> {
  return parseScheduleFlow(input);
}


const prompt = ai.definePrompt({
  name: 'parseSchedulePrompt',
  input: { schema: ParseScheduleInputSchema },
  output: { schema: ParseScheduleOutputSchema },
  prompt: `You are an expert project manager. You are an expert at parsing schedule data from various formats.
Parse the following schedule data and extract the tasks.
The output should be a list of tasks with name, start date, and finish date.
Dates should be in YYYY-MM-DD format.

Schedule Data:
{{{scheduleText}}}
`,
});

const parseScheduleFlow = ai.defineFlow(
  {
    name: 'parseScheduleFlow',
    inputSchema: ParseScheduleInputSchema,
    outputSchema: ParseScheduleOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      return { tasks: [] };
    }
    return output;
  }
);
