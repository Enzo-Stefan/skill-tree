export interface TheoryWordsEs {
  scenario: string;
  concept: string;
  options: Record<string, { text: string; why: string }>;
}

export const theoryEs: Record<string, TheoryWordsEs> = {
  "b-scan-first-touch": {
    scenario: "Un compañero va a pasarte el balón en el centro del campo. Un rival está a unos pasos detrás de ti y nadie está cerca por delante. ¿Qué haces antes de que llegue el balón?",
    options: {
      a: {
        text: "Miras por encima del hombro para ver dónde está el rival y luego eliges tu primer toque.",
        why: "Saber dónde está la presión antes de que llegue el balón te permite elegir un primer toque que proteja el balón y mantenga el juego en movimiento.",
      },
      b: {
        text: "Das un paso rápido hacia el balón para salir a su encuentro antes de que el rival se anticipe.",
        why: "Salir al encuentro del balón te hace llegar primero y funciona bien cuando el rival está a unos pasos detrás y no hay un segundo rival cerca por delante. Es más arriesgado si no ves dónde está el rival.",
      },
      c: {
        text: "Te quedas quieto con los ojos en el balón hasta que te llega.",
        why: "Probablemente controles el balón, pero solo te enteras del rival cuando ya lo tienes encima, así que tienes menos tiempo para decidir.",
      },
      d: {
        text: "Te alejas del balón para ganar más espacio frente al rival.",
        why: "Alejarte alarga el pase y lo hace más difícil para tu compañero, y le da al rival más opciones de llegar antes al balón.",
      },
    },
    concept: "Mira antes de que llegue el balón, para que tu primer toque sea una decisión y no una reacción.",
  },
  "b-safe-near-goal": {
    scenario: "Tu equipo gana 1-0 casi al final del partido. Tienes el balón cerca de tu propia portería y un rival corre hacia ti para presionarte.",
    options: {
      a: {
        text: "Pasas a un compañero libre por la banda, lejos de la presión.",
        why: "Un pase sencillo conserva el balón y aleja la presión de tu portería. Perder el balón en esta zona es lo más caro que puede pasarte.",
      },
      b: {
        text: "Das un pelotazo lo más lejos que puedas.",
        why: "Aleja el balón de tu portería, pero el rival suele recuperarlo enseguida, así que regalas la posesión sin un plan.",
      },
      c: {
        text: "Regateas al rival delante de tu propia portería.",
        why: "Si pierdes el balón aquí, el rival ya está cerca de tu portería. La ganancia es pequeña y el riesgo es grande cuando vas ganando.",
      },
    },
    concept: "Cerca de tu portería, la opción sencilla y segura suele ser la correcta.",
  },
  "b-delay-one-v-one": {
    scenario: "El rival recupera el balón y un delantero corre hacia ti con él. Eres el defensa más cercano y tus compañeros aún están volviendo.",
    options: {
      a: {
        text: "Te quedas entre el delantero y tu portería, frenas a una distancia segura y te mantienes de pie hasta que llegue ayuda.",
        why: "Retrasar al delantero da tiempo a tus compañeros para volver. Mantenerte de pie te permite reaccionar si el delantero cambia de dirección.",
      },
      b: {
        text: "Retrocedes hacia tu portería y dejas que el delantero siga avanzando.",
        why: "Ganas un poco de tiempo, pero cuanto más retrocedes, más espacio tiene el delantero para correr y para tirar.",
      },
      c: {
        text: "Te lanzas a por una entrada deslizante de inmediato.",
        why: "Si fallas, quedas en el suelo y fuera de la jugada, y el delantero te supera con solo tu portero para detenerlo.",
      },
    },
    concept: "Cuando tu equipo está en inferioridad, primero retrasa y entra solo cuando puedas ganar el balón con seguridad.",
  },
  "i-three-v-two": {
    scenario: "Tu equipo recupera el balón y sale al contraataque. Tienes el balón en el centro, un compañero corre a cada lado y 2 defensas han vuelto para pararte.",
    options: {
      a: {
        text: "Avanzas con el balón hacia el defensa más cercano y pasas al compañero libre del otro lado cuando ese defensa se ve obligado a salir.",
        why: "Avanzar hacia un defensa lo fija en su sitio. Cuando sale hacia ti, el compañero que viene por detrás queda libre y el otro defensa no puede cubrir a los dos.",
      },
      b: {
        text: "Haces una pared rápida con el compañero del lado del defensa más cercano.",
        why: "Una pared puede superar a un defensa que está cerca de ti si el compañero tiene espacio para recibir y devolver el balón. Funciona peor si los defensas se mantienen juntos y cubren el espacio de atrás.",
      },
      c: {
        text: "Pasas a uno de los compañeros en cuanto recuperas el balón.",
        why: "Mantiene la velocidad del contraataque, pero pasar demasiado pronto deja que los defensas se organicen y marquen al compañero antes de que hayas sacado a alguien de su posición.",
      },
      d: {
        text: "Sigues regateando solo e ignoras a los dos compañeros.",
        why: "Conviertes un 3 contra 2 en un 1 contra 2, y los defensas ya no tienen que preocuparse por los jugadores que van a tu lado.",
      },
    },
    concept: "Con un atacante de más, haz que un defensa se comprometa antes de pasar.",
  },
  "i-counter-press": {
    scenario: "Tu equipo pierde el balón en el campo rival. Varios compañeros están cerca de ti y el rival que recuperó el balón está rodeado de tus jugadores.",
    options: {
      a: {
        text: "Presionas el balón de inmediato con los jugadores más cercanos mientras otros cortan las opciones de pase.",
        why: "Justo después de una pérdida el rival aún no está organizado. Recuperar el balón enseguida, cuando muchos de tus jugadores están cerca, es mucho más fácil que hacerlo más tarde.",
      },
      b: {
        text: "Retrocedes a tu campo y colocas tu equipo.",
        why: "Es seguro, pero le da tiempo al rival para levantar la cabeza y jugar hacia delante, así que pierdes la oportunidad de recuperar el balón cerca de su portería.",
      },
      c: {
        text: "Te quedas quieto a ver qué hace el rival.",
        why: "Esperar le da al rival tiempo y espacio para dar un pase, y tus compañeros no pueden presionar bien si tú no participas.",
      },
    },
    concept: "El mejor momento para recuperar el balón es justo después de perderlo, cuando tus jugadores están cerca.",
  },
  "i-switch-compact": {
    scenario: "Tu equipo tiene el balón contra un rival que defiende muy junto en el centro del campo. Tu extremo del lado contrario está libre y tiene espacio.",
    options: {
      a: {
        text: "Cambias de banda con un pase largo y preciso al extremo libre.",
        why: "Un bloque junto no puede cubrir todo el ancho. Un cambio rápido obliga a los defensas a desplazarse, y el extremo gana espacio antes de que lleguen.",
      },
      b: {
        text: "Sigues pasando corto por el centro del campo.",
        why: "Conservas el balón, pero un bloque junto está hecho para defender justo ese espacio, así que es difícil superarlo.",
      },
      c: {
        text: "Regateas solo hacia el centro, donde hay mucha gente.",
        why: "Allí hay muchos defensas muy juntos, así que es probable que pierdas el balón mientras un compañero libre espera al otro lado.",
      },
    },
    concept: "Contra una defensa junta, usa el ancho del campo para abrirla.",
  },
  "a-protect-lead": {
    scenario: "Tu equipo gana 1-0 en un partido de liga y quedan 10 minutos. Tienes el balón en el centro del campo y el rival adelanta a muchos jugadores para buscar el gol.",
    options: {
      a: {
        text: "Conservas el balón con pases seguros y aprovechas el espacio que deja el rival cuando se adelanta.",
        why: "Mientras tienes el balón, el rival no puede atacar, y cuantos más jugadores manda hacia delante, más espacio se abre para un pase rápido y seguro o un contraataque.",
      },
      b: {
        text: "Llevas el balón al córner en el campo rival y lo proteges allí.",
        why: "Gasta tiempo lejos de tu portería. Funciona si puedes proteger el balón con el cuerpo y un compañero está cerca para apoyarte. Si estás solo y lo pierdes, el rival tiene un contraataque rápido.",
      },
      c: {
        text: "Das un pelotazo cada vez que recibes el balón.",
        why: "Alivia la presión un momento, pero el rival suele recuperar el balón enseguida y vuelve a atacar.",
      },
      d: {
        text: "Tiras a puerta desde 35 metros en cuanto puedes.",
        why: "Un tiro desde tan lejos casi nunca entra y devuelve el balón a un equipo que quiere atacar, así que ayuda más al rival que a ti.",
      },
    },
    concept: "Cuando ganas al final, la posesión es la mejor defensa.",
  },
  "a-build-vs-press": {
    scenario: "Tu equipo construye desde atrás. El rival presiona arriba con 3 delanteros, tu portero tiene el balón y tus dos laterales están abiertos y libres.",
    options: {
      a: {
        text: "Mueves el balón con pases cortos y rápidos entre el portero y los laterales libres hasta que un delantero quede fuera de posición.",
        why: "Tres delanteros no pueden cubrir todos los pases. Los pases rápidos los hacen correr y, en cuanto uno queda fuera de posición, hay un jugador libre para recibir el balón.",
      },
      b: {
        text: "Haces que un centrocampista baje entre los centrales para añadir un pasador más.",
        why: "Un jugador extra atrás da a tu equipo más opciones de pase de las que los delanteros pueden presionar. Funciona si ese centrocampista mantiene la calma bajo presión, pero deja menos cobertura en el medio si se pierde el balón.",
      },
      c: {
        text: "Das un balón largo hacia tu delantero.",
        why: "Supera la presión, pero el duelo está cerca del 50-50 y a menudo devuelves el balón al rival.",
      },
      d: {
        text: "Haces que un central avance regateando hacia los 3 delanteros.",
        why: "Un central que pierde el balón bajo presión deja la portería abierta, y los delanteros ya están lo bastante cerca para quitárselo.",
      },
    },
    concept: "Para superar una presión, crea un jugador extra y mueve el balón más rápido de lo que ellos pueden correr.",
  },
  "a-third-man": {
    scenario: "Tienes el balón en el centro del campo. El compañero que está delante de ti está de espaldas a la portería y bien marcado. Un tercer compañero hace una carrera al espacio a la espalda de la defensa y está en juego.",
    options: {
      a: {
        text: "Pasas al compañero marcado para que descargue de primera hacia el espacio al que corre tu otro compañero.",
        why: "El compañero marcado atrae a un defensa y la descarga encuentra al que corre con espacio a la espalda. Esto se llama combinación del tercer hombre.",
      },
      b: {
        text: "Das el balón por alto directamente al que hace la carrera.",
        why: "Se salta al compañero marcado y puede funcionar cuando el carril de pase está libre y el que corre está en juego. Es más difícil de calcular, y el balón puede ir directo al portero o a la defensa si el pase sale demasiado largo.",
      },
      c: {
        text: "Pasas hacia un lado para conservar el balón.",
        why: "Mantienes la posesión, pero pierdes la oportunidad de romper la defensa mientras el que corre tiene espacio.",
      },
      d: {
        text: "Regateas hacia el defensa que marca a tu compañero.",
        why: "Corres hacia los defensas y te alejas del espacio libre, así que es probable que pierdas el balón.",
      },
    },
    concept: "Un pase corto a un compañero marcado puede liberar a otro que no lo está.",
  },
  "e-deep-block": {
    scenario: "Tu equipo pierde 0-1 en el minuto 80. El rival tiene 10 jugadores por detrás del balón y defiende muy atrás, cerca de su área. Tienes el balón en el centro del campo.",
    options: {
      a: {
        text: "Mueves el balón rápido de lado a lado para estirarlos, metes a varios jugadores en el área y esperas con paciencia a que se abra un hueco.",
        why: "Un bloque bajo no puede cubrir todo el ancho, y los pases rápidos obligan a los defensas a moverse y perder su forma. Los jugadores que llegan al área te dan la opción de marcar cuando se abre un hueco.",
      },
      b: {
        text: "Tiras desde el borde del área cuando tienes un tiro despejado.",
        why: "Contra un bloque bajo el borde del área suele estar libre, y un tiro puede entrar o provocar un rechace. Funciona si el tiro no se bloquea siempre y tus jugadores siguen la jugada para el rechace.",
      },
      c: {
        text: "Metes balones largos al área cada vez que recuperas el balón.",
        why: "Lleva el balón a la zona de peligro, pero allí hay muchos defensas y suelen ganar los balones por alto, así que las ocasiones son raras.",
      },
      d: {
        text: "Pasas hacia atrás y frenas el ritmo del partido.",
        why: "Vas perdiendo y queda poco tiempo, y frenar el partido ayuda al equipo que va ganando.",
      },
    },
    concept: "Contra un bloque bajo, ten paciencia con el balón y rapidez en el pase.",
  },
  "e-press-trap": {
    scenario: "Tu equipo presiona arriba. El central rival tiene el balón y el único pase seguro es al lateral cerca de la banda. Eres el delantero más cercano.",
    options: {
      a: {
        text: "Curvas tu carrera para cerrar el pase hacia dentro y llevar al jugador hacia la banda, y luego presionáis juntos cuando el balón va allí.",
        why: "La línea de banda actúa como un defensa más. Cuando el balón va allí, el lateral tiene menos opciones de pase y tus compañeros pueden presionar en grupo.",
      },
      b: {
        text: "Corres directo hacia el central lo más rápido que puedes.",
        why: "Pone presión sobre el balón, pero puede pasar el balón por tu lado sin problema, y has gastado energía sin cerrar ninguna opción de pase.",
      },
      c: {
        text: "Presionas solo mientras tus compañeros se quedan en sus posiciones.",
        why: "Un jugador solo no puede ganar el balón. El rival sale de la presión con un pase y tu equipo deja grandes huecos a tu espalda.",
      },
    },
    concept: "Una buena presión tiene un plan: decide hacia dónde debe pasar el rival y cierra ese espacio en equipo.",
  },
  "e-extra-player": {
    scenario: "El marcador es 1-1 en el minuto 55 y al rival le acaban de expulsar a un jugador. Tu equipo juega ahora 11 contra 10.",
    options: {
      a: {
        text: "Mueves el balón rápido y usas todo el ancho para que los 10 defensas tengan que moverse sin parar y aparezca un jugador libre.",
        why: "Con un jugador más, siempre puedes encontrar a un compañero libre si el balón se mueve rápido. Los 10 jugadores tienen que cubrir todo el campo y pronto pierden su forma.",
      },
      b: {
        text: "Juegas directo con balones largos, porque tienes más jugadores.",
        why: "Más jugadores ayudan en los duelos por alto, pero los balones largos se pierden más a menudo y desaprovechan tu ventaja numérica en el suelo.",
      },
      c: {
        text: "Frenas el ritmo del partido y te quedas en tus posiciones habituales.",
        why: "Jugar al mismo ritmo da a los 10 jugadores tiempo para acomodarse a una nueva forma, así que tu jugador extra se desaprovecha.",
      },
    },
    concept: "La ventaja de un jugador se aprovecha moviendo el balón rápido, no corriendo más.",
  },
};
