// Reading pages written for this project: the beginner guide and the legal pages. Plain text, two languages.
export interface Page { title: { es: string; en: string }; body: { es: string[]; en: string[] } }

export const BEGINNERS: Record<string, Page> = {
  introduccion: {
    title: { es: 'Introducción: cómo funciona un acordeón de botones', en: 'Introduction: how a button accordion works' },
    body: {
      es: [
        'El acordeón de botones diatónico tiene dos lados. Con la mano derecha tocas la melodía en los botones; con la izquierda, los bajos y los acordes. Entre las dos manos está el fuelle.',
        'Cada botón da dos notas distintas: una cuando jalas el fuelle y otra cuando lo cierras. Por eso cada botón tiene dos nombres, y por eso esta app te dice siempre hacia dónde va el fuelle.',
        'El acordeón de tres filas más común en la música norteña se llama Sol (GCF): sus tres filas son de Fa, Do y Sol, de afuera hacia adentro. Tiene 34 botones, o 31 en el modelo más chico.',
        'Empieza jalando. Casi todo el curso se toca jalando al principio, porque así no hay que pensar en el fuelle y las manos aprenden dónde están los botones. Cerrar llega después.',
        'Toca de 15 a 20 minutos al día. Es mejor poco y diario que mucho una vez por semana.',
      ],
      en: [
        'The diatonic button accordion has two sides. With the right hand you play the melody on the buttons; with the left, the bass and chords. The bellows sit between the two hands.',
        'Every button gives two different notes: one when you pull the bellows and another when you push it closed. That is why each button has two names, and why this app always tells you which way the bellows goes.',
        'The most common three-row accordion in norteño music is called Sol (GCF): its three rows are Fa, Do and Sol, from the outside in. It has 34 buttons, or 31 on the smaller model.',
        'Start by pulling. Almost the whole course is played pulling at first, because then you do not have to think about the bellows and your hands learn where the buttons are. Pushing comes later.',
        'Play 15 to 20 minutes a day. A little every day beats a lot once a week.',
      ],
    },
  },
  'cual-acordeon-comprar': {
    title: { es: 'Qué acordeón comprar', en: 'Which accordion to buy' },
    body: {
      es: [
        'Para empezar en música norteña y tejana, lo más común es uno de tres filas en Sol (GCF), de 34 botones. Es el que usan casi todos los maestros, así que es el más fácil de aprender con ayuda.',
        'Si tienes poco presupuesto, un acordeón de 31 botones sirve igual: le faltan tres botones de las orillas que casi no se usan al principio.',
        'Antes de comprar uno usado, revisa: que todos los botones suban solos, que el fuelle no se escape (cierra el aire y trata de abrirlo con un botón apretado), que las correas estén firmes y que todas las notas suenen parejas.',
        'Si puedes, pídele a un maestro o a un acordeonero que lo pruebe contigo. Un oído experimentado detecta una voz desafinada en segundos.',
        'No necesitas el mejor para empezar. Necesitas uno que suene bien y que no se desafine.',
      ],
      en: [
        'To start in norteño and Tex-Mex music, the most common choice is a three-row accordion in G (GCF) with 34 buttons. It is the one almost every teacher uses, so it is the easiest to learn with help.',
        'On a small budget, a 31-button accordion works just as well: it lacks three buttons on the edges that you hardly use at first.',
        'Before buying a used one, check that every button springs back, that the bellows does not leak (hold the air in and try to open it with a button pressed), that the straps are firm and that all notes sound even.',
        'If you can, ask a teacher or an accordionist to try it with you. An experienced ear catches an out-of-tune reed in seconds.',
        'You do not need the best one to start. You need one that sounds good and stays in tune.',
      ],
    },
  },
  'tono-de-tu-acordeon': {
    title: { es: 'El tono de tu acordeón', en: 'The key of your accordion' },
    body: {
      es: [
        'El tono es el nombre de la fila del medio y de las otras dos. Un acordeón Sol se llama GCF porque sus filas son de Sol, Do y Fa. Uno en Fa es FBbEb, uno en Mi es EAD, y así.',
        'Todos tienen los mismos botones en los mismos lugares. Lo único que cambia es el tono de cada nota. Por eso, una lección que dice «tercer botón de la fila de en medio, cerrando» sirve en todos, y la app solo cambia los nombres de las notas.',
        'Escoge el tono por la voz del cantante o por el grupo con el que vas a tocar. Si no sabes cuál, empieza con Sol.',
        'En esta app, cambia tu acordeón en Ajustes o en la página de lecciones. Las notas y el sonido siguen tu elección.',
      ],
      en: [
        'The key is the name of the middle row and the other two. A Sol accordion is called GCF because its rows are G, C and F. One in F is FBbEb, one in E is EAD, and so on.',
        'They all have the same buttons in the same places. Only the pitch of each note changes. That is why a lesson that says "third button of the middle row, pushing" works on all of them, and the app only changes the note names.',
        'Choose the key by the singer\'s voice or the group you will play with. If you do not know which, start with G.',
        'In this app, change your accordion in Settings or on the lessons page. The notes and the sound follow your choice.',
      ],
    },
  },
  'historia-del-acordeon': {
    title: { es: 'Un poco de historia', en: 'A little history' },
    body: {
      es: [
        'El acordeón se patentó en Viena en 1829, y en pocos años se hizo popular en Alemania, Bohemia y el resto de Europa central.',
        'En el siglo XIX, inmigrantes alemanes y checos llevaron el acordeón diatónico al norte de México y al sur de Texas. Ahí se mezcló con la música local.',
        'De esa mezcla nacieron la música norteña y el conjunto tejano, donde el acordeón de botones lleva la melodía junto con el bajo sexto.',
        'Hoy se toca en corridos, cumbias, polkas y baladas, y se aprende cada vez más en línea.',
      ],
      en: [
        'The accordion was patented in Vienna in 1829 and within a few years became popular in Germany, Bohemia and the rest of central Europe.',
        'In the 19th century, German and Czech immigrants brought the diatonic accordion to northern Mexico and south Texas, where it blended with local music.',
        'That blend gave birth to norteño music and Tejano conjunto, where the button accordion carries the melody together with the bajo sexto.',
        'Today it is played in corridos, cumbias, polkas and ballads, and more and more people learn it online.',
      ],
    },
  },
}

const NOTE = {
  es: 'Texto de ejemplo para un proyecto nuevo. Antes de publicar, pídele a un abogado que lo revise y lo adapte a tu negocio y a tu país.',
  en: 'Sample text for a new project. Before you publish, have a lawyer review it and adapt it to your business and country.',
}
export const LEGAL: Record<string, Page> = {
  terminos: {
    title: { es: 'Términos y condiciones', en: 'Terms and conditions' },
    body: {
      es: [NOTE.es, 'Fuelle es una herramienta para aprender a tocar canciones en un acordeón de botones. Al usarla aceptas estos términos.', 'Tu cuenta y tus datos: no hay cuentas en esta versión; tus ajustes y tus canciones se guardan en tu navegador.', 'Tus archivos: solo puedes analizar grabaciones que tengas derecho a usar. Tú eres responsable de tener ese derecho.', 'Resultados: el análisis es automático y puede tener errores. No garantizamos que una canción salga exacta. Revisa siempre con tu oído.', 'Planes: en esta versión de demostración los planes no cobran nada y solo cambian lo que ves en tu navegador.', 'Cambios: podemos actualizar estos términos y avisaremos en esta página.'],
      en: [NOTE.en, 'Fuelle is a tool for learning to play songs on a button accordion. By using it you accept these terms.', 'Your account and data: there are no accounts in this version; your settings and songs are kept in your browser.', 'Your files: you may only analyze recordings you have the right to use. You are responsible for having that right.', 'Results: the analysis is automatic and can contain mistakes. We do not guarantee that a song comes out exact. Always check with your ear.', 'Plans: in this demonstration version plans charge nothing and only change what you see in your browser.', 'Changes: we may update these terms and will say so on this page.'],
    },
  },
  privacidad: {
    title: { es: 'Aviso de privacidad', en: 'Privacy notice' },
    body: {
      es: [NOTE.es, 'Qué guardamos: tus ajustes, tu avance en las lecciones y las canciones que agregas. Todo queda en tu navegador, en tu aparato.', 'Qué no hacemos: el audio se analiza en tu aparato y no se envía a ningún servidor. No usamos anuncios ni rastreadores.', 'Cómo borrarlo: borra los datos del sitio en la configuración de tu navegador, o quita cada canción desde «Mis canciones».', 'Si pones el reproductor en otro sitio, ese sitio solo recibe lo que está en el enlace de la canción.', 'Contacto: escríbenos desde la página de contacto.'],
      en: [NOTE.en, 'What we keep: your settings, your progress in the lessons and the songs you add. All of it stays in your browser, on your device.', 'What we do not do: audio is analyzed on your device and is not sent to any server. We use no ads or trackers.', 'How to delete it: clear the site data in your browser settings, or remove each song from "My songs".', 'If you place the player on another site, that site only receives what is in the song link.', 'Contact: write to us from the contact page.'],
    },
  },
  'derechos-de-autor': {
    title: { es: 'Derechos de autor', en: 'Copyright' },
    body: {
      es: [NOTE.es, 'Las canciones que analizas son de sus autores. Fuelle no las distribuye, no las publica y no las comparte: se quedan en tu aparato.', 'Si usas una canción en clase o la publicas en un sitio, asegúrate de tener permiso del dueño de los derechos.', 'Las lecciones de esta app usan canciones de dominio público y escalas, que son de todos.', 'Si crees que algo en el sitio infringe tus derechos, escríbenos desde la página de contacto con los datos para localizarlo.'],
      en: [NOTE.en, 'The songs you analyze belong to their authors. Fuelle does not distribute, publish or share them: they stay on your device.', 'If you use a song in class or publish it on a site, make sure you have permission from the rights holder.', 'The lessons in this app use public-domain songs and scales, which belong to everyone.', 'If you believe something on the site infringes your rights, write to us from the contact page with the details to find it.'],
    },
  },
  reembolsos: {
    title: { es: 'Reembolsos', en: 'Refunds' },
    body: {
      es: [NOTE.es, 'En esta versión de demostración no se cobra nada, así que no hay nada que reembolsar.', 'Cuando se agreguen pagos reales, aquí se explicará el plazo para cancelar y cómo pedir un reembolso.'],
      en: [NOTE.en, 'This demonstration version charges nothing, so there is nothing to refund.', 'When real payments are added, this page will explain the cancellation period and how to ask for a refund.'],
    },
  },
  contacto: {
    title: { es: 'Contacto', en: 'Contact' },
    body: {
      es: ['Escríbenos a hola@tu-dominio.com (cambia esta dirección por la tuya antes de publicar).', 'Cuéntanos qué pasó, en qué aparato y en qué navegador, y si puedes, mándanos una captura de pantalla.'],
      en: ['Write to us at hola@your-domain.com (change this address to yours before you publish).', 'Tell us what happened, on which device and in which browser, and if you can, send a screenshot.'],
    },
  },
}
