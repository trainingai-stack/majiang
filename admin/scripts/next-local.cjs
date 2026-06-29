#!/usr/bin/env node

const { spawnSync } = require('node:child_process')
const path = require('node:path')

const nextBin = require.resolve('next/dist/bin/next')
const args = process.argv.slice(2)

const result = spawnSync(process.execPath, [nextBin, ...args], {
  cwd: path.resolve(__dirname, '..'),
  stdio: 'inherit',
  env: {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: process.env.NEXT_TELEMETRY_DISABLED || '1'
  }
})

process.exit(result.status ?? 1)
