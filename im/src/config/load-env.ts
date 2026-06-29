import * as fs from 'fs'
import * as path from 'path'

export function loadEnv(): void {
  const cwd = process.cwd()
  const envFiles = [
    path.resolve(__dirname, '../../.env'),
    path.basename(cwd) === 'im'
      ? path.resolve(cwd, '.env')
      : path.resolve(cwd, 'im/.env'),
  ]

  Array.from(new Set(envFiles)).forEach(loadEnvFile)
}

function loadEnvFile(filePath: string): void {
  if (!fs.existsSync(filePath)) {
    return
  }

  const content = fs.readFileSync(filePath, 'utf8')
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      return
    }

    const separatorIndex = trimmed.indexOf('=')
    if (separatorIndex < 0) {
      return
    }

    const key = trimmed.slice(0, separatorIndex).trim()
    const value = stripQuotes(trimmed.slice(separatorIndex + 1).trim())
    if (key) {
      process.env[key] = value
    }
  })
}

function stripQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"'))
    || (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }

  return value
}
