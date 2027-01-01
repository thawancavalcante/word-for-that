import { execFileSync } from 'node:child_process';

/** The date of the last commit of each file, from `git log`, which starts at the newest. */
export function readLog(log: string) {
  const dates = new Map<string, string>();
  let date = '';
  for (const line of log.split('\n').filter(Boolean)) {
    if (line.startsWith('@')) date = line.slice(1);
    else if (!dates.has(line)) dates.set(line, date);
  }
  return dates;
}

/** The newest date of some files. A file without a commit has none. */
export const newest = (dates: Map<string, string>, files: string[]) =>
  files.flatMap((file) => dates.get(file) ?? []).sort().at(-1);

/** Empty without the whole history, as in a copy with only the last commit: no date is better than a wrong one. */
export function changeDates() {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') return new Map<string, string>();
    return readLog(git('log', '--format=@%cs', '--name-only', '--relative', '--', 'src/content', 'src/demos'));
  } catch {
    return new Map<string, string>(); // no git here
  }
}
