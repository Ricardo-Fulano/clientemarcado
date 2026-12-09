import { normalizarIdioma, type Idioma } from './idiomas'
const textos = {
  'pt-BR': { feed: 'Feed', pagina: 'Minha página', painel: 'Configurações', compartilhar: 'Compartilhar', copiado: 'Link copiado!', copiar: 'Copie o endereço público da MiniPage:', privado: 'Somente você vê estes controles', nav: 'Navegação da sua MiniPage' },
  'en-US': { feed: 'Feed', pagina: 'My page', painel: 'Settings', compartilhar: 'Share', copiado: 'Link copied!', copiar: 'Copy the public MiniPage address:', privado: 'Only you can see these controls', nav: 'Your MiniPage navigation' },
  'es-ES': { feed: 'Feed', pagina: 'Mi página', painel: 'Configuración', compartilhar: 'Compartir', copiado: '¡Enlace copiado!', copiar: 'Copia la dirección pública de MiniPage:', privado: 'Solo tú ves estos controles', nav: 'Navegación de tu MiniPage' },
  'fr-FR': { feed: 'Feed', pagina: 'Ma page', painel: 'Paramètres', compartilhar: 'Partager', copiado: 'Lien copié !', copiar: 'Copiez l’adresse publique de la MiniPage :', privado: 'Vous seul voyez ces commandes', nav: 'Navigation de votre MiniPage' },
  'de-DE': { feed: 'Feed', pagina: 'Meine Seite', painel: 'Einstellungen', compartilhar: 'Teilen', copiado: 'Link kopiert!', copiar: 'Öffentliche MiniPage-Adresse kopieren:', privado: 'Nur Sie sehen diese Steuerelemente', nav: 'Navigation Ihrer MiniPage' },
  'it-IT': { feed: 'Feed', pagina: 'La mia pagina', painel: 'Impostazioni', compartilhar: 'Condividi', copiado: 'Link copiato!', copiar: 'Copia l’indirizzo pubblico della MiniPage:', privado: 'Solo tu vedi questi controlli', nav: 'Navigazione della tua MiniPage' },
} satisfies Record<Idioma, Record<string, string>>
export function navegacao52(idioma: unknown) { return textos[normalizarIdioma(idioma)] }
