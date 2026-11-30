import { NextRequest, NextResponse } from 'next/server'

// Bloco 54: migração pública controlada pela flag existente. Rotas de operação
// e integrações no domínio legado continuam no mesmo host.
const ROTAS_LEGADAS = new Set([
  'api', 'auth', 'oauth', 'painel', 'login', 'cadastro', 'aceite-plano',
  'pos-confirmacao', 'redefinir-senha', 'contato-inicial', 'contrato-de-adesao',
  'convite', 'parceiro', 'demo', 'paddle-sandbox-teste', 'cartao',
  'brand', 'banners', 'images', 'assets', 'static', 'public', '_next',
])
const SLUG_PUBLICA = /^[a-z0-9_][a-z0-9_-]*$/i

// Somente a raiz, páginas públicas de um segmento (incluindo páginas institucionais),
// agenda pública e vCard. Cartões/PWA antigos preservam sua origem de instalação.
function caminhoPublicoMigravel(pathname: string): string | null {
  if (pathname === '/') return '/'
  const partes = pathname.replace(/\/$/, '').split('/').slice(1)
  const slug = (partes[0] || '').replace(/^@/, '')
  if (!SLUG_PUBLICA.test(slug) || ROTAS_LEGADAS.has(slug.toLowerCase())) return null
  if (partes.length === 1) return `/${slug}`
  if (partes.length === 2 && ['agendar', 'contato.vcf'].includes(partes[1])) {
    return `/${slug}/${partes[1]}`
  }
  return null
}

export function middleware(request: NextRequest) {
  const host = request.headers.get('host') || ''
  const hostLower = host.toLowerCase()
  const ehMinipage = hostLower === 'minipage.pro' || hostLower === 'www.minipage.pro'
  let pathname: string
  try { pathname = decodeURIComponent(request.nextUrl.pathname) }
  catch { return NextResponse.next() }
  const ehRaiz = pathname === '/'
  const dominioAntigo = hostLower === 'clientemarcado.com.br' || hostLower === 'www.clientemarcado.com.br'
  if (dominioAntigo && process.env.MINIPAGE_DOMINIO_UNICO_ENABLED === 'true' &&
      (request.method === 'GET' || request.method === 'HEAD')) {
    const caminho = caminhoPublicoMigravel(pathname)
    // Não transforme separadores codificados em novos segmentos de rota.
    if (caminho && !/%(?:2f|5c)/i.test(request.nextUrl.pathname)) {
      const destino = new URL('https://minipage.pro')
      destino.pathname = caminho
      destino.search = request.nextUrl.search
      return NextResponse.redirect(destino, 301)
    }
  }

  // www.minipage.pro/{slug} deve virar minipage.pro/{slug} (redirect permanente) - evita
  // que o Google veja as duas versoes como paginas diferentes (conteudo duplicado). Como
  // isso muda o HOST (nao so o path), precisa montar a URL de destino na mao, com
  // NextResponse.redirect(url) explicito, aplicado ANTES de qualquer outra regra de
  // minipage.pro abaixo, ja que "www.minipage.pro" tambem bate em ehMinipage.
  if (hostLower === 'www.minipage.pro') {
    const destino = new URL(request.url)
    destino.hostname = 'minipage.pro'
    return NextResponse.redirect(destino, 308)
  }

  // Ativacao controlada: sem esta flag, a raiz continua usando o dominio comercial antigo.
  // Somente habilite apos revisar Supabase, Asaas, links de retorno, Vercel e DNS.
  if (ehMinipage && ehRaiz && process.env.MINIPAGE_DOMINIO_UNICO_ENABLED !== 'true') {
    return NextResponse.redirect('https://www.clientemarcado.com.br')
  }

  // /@slug continua funcionando (compatibilidade), mas o link oficial divulgado agora e
  // sem @. Redireciona automaticamente pra manter só um link "canônico" sendo usado,
  // em qualquer dominio (minipage.pro ou clientemarcado.com.br). Cobre tambem /@slug/agendar.
  if (pathname.startsWith('/@')) {
    const novaUrl = request.nextUrl.clone()
    novaUrl.pathname = '/' + pathname.slice(2)
    return NextResponse.redirect(novaUrl, 308)
  }

  // Etapa 3D: tela de consentimento OAuth (somente clientemarcado.com.br). O token da solicitacao (?req=) vive na URL enquanto o fluxo esta ativo:
  // nada de cache e nada de Referer. As regras de minipage.pro acima NAO sao afetadas (este bloco so roda fora de minipage.pro).
  if (pathname === '/oauth/consent') {
    const resposta = NextResponse.next()
    resposta.headers.set('Cache-Control', 'no-store')
    resposta.headers.set('Referrer-Policy', 'no-referrer')
    return resposta
  }

  return NextResponse.next()
}

// Exclui arquivos internos do Next. As regras acima delimitam os redirecionamentos.
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
