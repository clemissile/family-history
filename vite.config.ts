import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const DATA_DIR = resolve(import.meta.dirname, 'src/data')
const VIRTUAL_ID = 'virtual:data-info'
const RESOLVED_ID = '\0' + VIRTUAL_ID

const git = (...args: string[]) => execFileSync('git', args, { cwd: import.meta.dirname, encoding: 'utf8' }).trimEnd()

/**
 * Date de dernière modification des données (src/data) :
 * - date du dernier commit touchant src/data ;
 * - sauf s'il y a des modifications non commitées : date de modification des fichiers concernés.
 */
function computeDataLastModified(): string {
  const mtime = (files: string[]) => Math.max(...files.map((f) => statSync(f).mtimeMs))
  const allFiles = readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).map((f) => join(DATA_DIR, f))
  try {
    const dirty = git('status', '--porcelain', '--', 'src/data')
      .split('\n')
      .filter(Boolean)
      .map((line) => resolve(import.meta.dirname, line.slice(3)))
      .filter((f) => allFiles.includes(f))
    if (dirty.length) return new Date(mtime(dirty)).toISOString()
    const committed = git('log', '-1', '--format=%cI', '--', 'src/data')
    if (committed) return new Date(committed).toISOString()
  } catch {
    // Pas de dépôt git : on se rabat sur les dates des fichiers
  }
  return new Date(mtime(allFiles)).toISOString()
}

/** Expose `lastModified` via `import { lastModified } from 'virtual:data-info'`. */
function dataInfo(): Plugin {
  return {
    name: 'data-info',
    resolveId: (id) => (id === VIRTUAL_ID ? RESOLVED_ID : undefined),
    load: (id) => (id === RESOLVED_ID ? `export const lastModified = ${JSON.stringify(computeDataLastModified())}` : undefined),
    // En dev, recalcule la date dès qu'un fichier de données change
    handleHotUpdate({ file, server, modules }) {
      if (!resolve(file).startsWith(DATA_DIR)) return
      const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
      if (!mod) return
      server.moduleGraph.invalidateModule(mod)
      return [...modules, mod]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), dataInfo()],
})
