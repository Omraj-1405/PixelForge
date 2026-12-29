import { passwordProblem } from './settings.js'
import { run } from '@arshad-shah/qpdf-wasm'

// Never use raw diagnostics in the UI. Some tools can include input arguments.
export class ToolError extends Error {}
const broken = 'This PDF could not be processed cleanly. It may be damaged or unsupported. Try a fresh copy.'
const wrong = 'Incorrect password. Check the opening password and try again.'

// Each call uses the module's private in-memory filesystem.
async function invoke(bytes, flags, wasmUrl, output=false) {
  let result
  try {
    result=await run([...flags,'in.pdf',...(output?['out.pdf']:[])],{'in.pdf':bytes},{wasmUrl})
  } catch (err) {
    if (err.name==='RangeError' || /memory|allocation/i.test(err.message)) throw new RangeError()
    throw new ToolError('The local PDF engine stopped. Reload the app and try a smaller file.')
  }
  if (/out of memory|allocation failed/i.test(result.stderr)) throw new RangeError()
  return result
}

async function flag(bytes, option, wasmUrl) {
  const result=await invoke(bytes,[option],wasmUrl)
  const accepted=option==='--is-encrypted'?[0,2]:[0,2,3]
  if (result.stderr?.trim() || !accepted.includes(result.exitCode)) throw new ToolError(broken)
  return result.exitCode
}

export async function checkLocked(bytes, wasmUrl) {
  if (await flag(bytes,'--is-encrypted',wasmUrl)!==0) {
    throw new ToolError('This PDF is not encrypted. Choose a PDF that needs an opening password.')
  }
  if (await flag(bytes,'--requires-password',wasmUrl)!==0) {
    throw new ToolError('This PDF opens without a password. Unlock only supports files that require an opening password.')
  }
}

export async function rewrite(bytes, flags, wasmUrl) {
  const result=await invoke(bytes,flags,wasmUrl,true)
  if (result.exitCode!==0 || !result.files['out.pdf']?.length) {
    if (flags.includes('--decrypt') && /invalid password|incorrect password/i.test(result.stderr)) throw new ToolError(wrong)
    throw new ToolError(broken)
  }
  return result.files['out.pdf']
}

export async function protect(bytes, password, confirmation, wasmUrl) {
  const problem=passwordProblem(password,confirmation ?? '')
  if (problem) throw new ToolError(problem)
  if (await flag(bytes,'--is-encrypted',wasmUrl)!==2) {
    throw new ToolError('This PDF is already protected. Start with an unlocked copy.')
  }
  // qpdf needs a separate, nonempty owner value. Only the user's opening
  // password is needed to read the PDF. Neither value is stored by the app.
  const owner=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
  const out=await rewrite(bytes,['--encrypt','--user-password='+password,'--owner-password='+owner,'--bits=256','--'],wasmUrl)
  await checkLocked(out,wasmUrl)
  return out
}

export async function unlock(bytes,password,wasmUrl) {
  const problem=passwordProblem(password)
  if (problem) throw new ToolError(problem)
  await checkLocked(bytes,wasmUrl)
  // Ask qpdf to use only the exact supplied password. No retries or guesses.
  const out=await rewrite(bytes,['--suppress-password-recovery','--password='+password,'--decrypt'],wasmUrl)
  if (await flag(out,'--is-encrypted',wasmUrl)!==2) throw new ToolError('The result is still encrypted. No copy was created.')
  return out
}
