import { parseArgs } from 'node:util';
import pkg from '../package.json' with { type: 'json' };

const USAGE = `yearincode ${pkg.version}

Usage:
  yearincode                 make your video
  yearincode export          write this machine's stats file
  yearincode render [files]  make a video from stats files
  yearincode sources         show where your session data is looked for
  yearincode --demo          make a video from made-up data
`;

export async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: { version: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
    allowPositionals: true,
    strict: false,
  });
  if (values.version) {
    console.log(pkg.version);
    return 0;
  }
  console.log(USAGE);
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
