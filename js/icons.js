// Ícones próprios da Ilha Bruma: SVG inline, traço simples, sem fonte/arquivo externo.
// Fase 4 (interface): substituem os emojis do HUD/menu. Dados puros, testáveis no Node.
// Cada ícone é o miolo de um <svg viewBox="0 0 24 24"> com stroke currentColor.
const P={
// sair: porta com seta
sair:'<path d="M14 4h5v16h-5"/><path d="M3 12h11M10 7l5 5-5 5"/>',
// convidar: envelope
trocar:'<path d="M4 7h13M13 3l4 4-4 4"/><path d="M20 17H7M11 13l-4 4 4 4"/>',
share:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
// chamar: megafone com ondas
call:'<path d="M4 10v4h3l7 5V5l-7 5H4z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>',
// mapa: folha dobrada com pin
map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/><circle cx="12" cy="10" r="1.6"/>',
// ajustes: engrenagem
cfg:'<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.6M12 17.9v2.6M3.5 12h2.6M17.9 12h2.6M6 6l1.8 1.8M16.2 16.2L18 18M18 6l-1.8 1.8M7.8 16.2L6 18"/><circle cx="12" cy="12" r="6.2" stroke-dasharray="3.4 2.9"/>',
// descansar: lua e z
rest:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/><path d="M16 4h4l-4 4h4"/>',
// comer/beber: folha com gota (serve carnívoro e herbívoro)
use:'<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15z"/><path d="M5 19c3-6 7-10 12-12"/>',
// correr: pegadas com vento
run:'<path d="M3 8h7M2 12h9M3 16h6"/><path d="M15 5c2 1 3 3 3 5l4 3M18 10l-3 4 1 6"/>',
// atacar: garra
abil:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>',
atk:'<path d="M5 3c1 6 4 10 9 13-6 1-11-3-12-9"/><path d="M12 3c1 6 4 10 9 13-6 1-11-3-12-9"/>',
// faro: nariz/ondas de cheiro
faro:'<path d="M9 4c-2 4-2 7 0 10a3.5 3.5 0 0 0 6 0c2-3 2-6 0-10"/><path d="M4 20c2-1.5 5-1.5 8 0s6 1.5 8 0"/>',
// pular: arco com seta
jump:'<path d="M4 20c4-9 12-9 16 0"/><path d="M12 4v6M8.5 7L12 3.5 15.5 7"/><path d="M3 20h18"/>',
// tela cheia: cantos
full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
// instalar: baixar para a tela
inst:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 7v7M8.5 11L12 14.5 15.5 11"/>',
// solo: pegada
solo:'<ellipse cx="12" cy="15" rx="4" ry="5"/><circle cx="5.5" cy="9" r="1.8"/><circle cx="12" cy="6.5" r="1.9"/><circle cx="18.5" cy="9" r="1.8"/>',
// criar sala: dois dinos/cabeças -> pessoas
criar:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-5.5 6-5.5s6 2 6 5.5"/><path d="M18 5v6M15 8h6"/>',
// entrar: chave
entrar:'<circle cx="8" cy="14" r="4.5"/><path d="M11.5 10.5L20 2M16 6l3 3M13.5 8.5l2.5 2.5"/>',
// retomar: relógio com seta
retomar:'<path d="M4 12a8 8 0 1 1 2.3 5.6"/><path d="M4 20v-5h5"/><path d="M12 8v4l3 2"/>',
// fechar: x
fechar:'<path d="M5 5l14 14M19 5L5 19"/>',
// vida: coração
vida:'<path d="M12 20s-7-4.6-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.4-9 9-9 9z"/>',
// fome: folha
fome:'<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15z"/>',
// sede: gota
sede:'<path d="M12 3c3.5 4.5 6 8 6 11a6 6 0 1 1-12 0c0-3 2.5-6.5 6-11z"/>',
// energia: raio
energia:'<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
// fôlego: vento
folego:'<path d="M3 8h10a3 3 0 1 0-3-3M2 12h14a3 3 0 1 1-3 3M3 16h7"/>',
// crescimento: broto
cresc:'<path d="M12 21v-8"/><path d="M12 13C12 9 9 6 4.5 6c0 4.5 3 7 7.5 7z"/><path d="M12 11c0-4 3-6.5 7.5-6.5 0 4.5-3 6.5-7.5 6.5z"/>',
// corpo: escudo
corpo:'<path d="M12 3l7 2.5V11c0 5-3 8.5-7 10-4-1.5-7-5-7-10V5.5L12 3z"/>',
up:'<path d="M12 19V6M6 11l6-6 6 6"/>',
down:'<path d="M12 5v13M6 13l6 6 6-6"/>',
cam:'<path d="M3 8h3l2-3h8l2 3h3v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
ctr:'<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
// mais ações (1.11.1): três pontos do menu secundário
mais:'<circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/>'};
export const ICON_NAMES=Object.keys(P);
export const icon=(n,cls='ic')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[n]||''}</svg>`;
// informações do menu de escolha (índice = SP em rules.js / SPECIES em pose.js)
export const SPECIES_INFO=[
{n:'Velociraptor',dieta:'Carnívoro',tag:'Rápido e ágil',desc:'Pequeno, veloz e o melhor caçador em grupo. Cresce rápido, mas aguenta pouca pancada.',vel:5,forca:2,vida:2},
{n:'Parassauro',dieta:'Herbívoro',tag:'O cantor da ilha',desc:'Crista sonora que chama de longe. Corre bem e vive de arbustos e água fresca.',vel:4,forca:2,vida:2},
{n:'Tricerátopo',dieta:'Herbívoro',tag:'Tanque de chifres',desc:'Lento, mas a cabeçada dói. Difícil de derrubar quando adulto.',vel:3,forca:4,vida:4},
{n:'T-Rex',dieta:'Carnívoro',tag:'O rei da ilha',desc:'Mordida devastadora e presença que espanta todo mundo. Fome de gigante.',vel:3,forca:5,vida:5},
{n:'Estegossauro',dieta:'Herbívoro',tag:'Placas e espinhos',desc:'Devagar e tranquilo, com cauda perigosa para quem chega perto demais.',vel:2,forca:4,vida:4},
{n:'Apatossauro',dieta:'Herbívoro',tag:'Gigante gentil',desc:'O maior da ilha: quase nada te ameaça, mas encher essa barriga leva tempo.',vel:2,forca:3,vida:5},
{n:'Espinossauro',dieta:'Carnívoro',tag:'O pescador de vela',desc:'Maior que o T-Rex, com vela nas costas e focinho de crocodilo. Dono dos rios e do pântano.',vel:3,forca:5,vida:5},
{n:'Pterodáctilo',dieta:'Carnívoro',tag:'Asas da ilha',desc:'Voo de verdade: segure Subir para decolar e ganhar altura, Descer para pousar. Rápido e frágil: caça pelo alto e foge pelo céu.',vel:5,forca:2,vida:2},
{n:'Plesiossauro',dieta:'Carnívoro',tag:'O pescoço do lago',desc:'Nada na superfície e mergulha fundo com Subir/Descer, pescando no caminho. Na terra não anda; na água, manda.',vel:4,forca:3,vida:4}];
