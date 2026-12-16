import {POST as issuePreview} from '../../../lib/mp3/b130z8-server'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export async function POST(req:Request){return issuePreview(req)}
