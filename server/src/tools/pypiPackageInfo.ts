import { tool } from 'langchain';
import { z } from 'zod';

const packageNameFormat = /^[A-Za-z0-9]([A-Za-z0-9._-]*[A-Za-z0-9])?$/;

const packageName = z
  .string()
  .trim()
  .regex(packageNameFormat, 'Invalid Package Name')
  .min(1)
  .max(100, { message: 'Package name cannot be greater than 100 characters' })
  .describe('The Python package name to look up, e.g. requests');

export default tool(
  async ({ packageName }) => {

      const response = await fetch(`https://pypi.org/pypi/${encodeURIComponent(packageName)}/json`, {
        signal: AbortSignal.timeout(10_000),
      });

      if(response.status === 404){
        throw new Error(`PyPI has no package named "${packageName}".`);
      }

      if (!response.ok) {
        throw new Error(`PyPI request failed with status ${response.status}.`);
      }
      
      const data = (await response.json()) as {
      info: {
        name: string;
        version: string;
        summary: string | null;
        requires_python: string | null;
        home_page: string | null;
        project_urls: Record<string, string> | null;
      };
    };

    const info = data.info;
    
    const summary = info.summary || 'not specified';

    const requiresPython = info.requires_python || 'not specified';

    const homePage =
      info.home_page ||
      info.project_urls?.Homepage ||
      info.project_urls?.Home;

    // 8. Return only the required information
    return [
      `Name: ${info.name}`,
      `Latest version: ${info.version}`,
      `Summary: ${summary}`,
      `Requires Python: ${requiresPython}`,
      ...(homePage ? [`Home page: ${homePage}`] : []),
    ].join('\n');
     
  },
  {
    name: 'pypi_package_info',
    description: 'Use this tool to retrieve the latest Python package information from PyPI.',
    schema: z.object({ packageName }),
  },
);
