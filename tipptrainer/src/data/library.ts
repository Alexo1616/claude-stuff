import type { LibraryText } from '../core/types';

/**
 * Mitgelieferte Textbibliothek. Alle Texte sind gemeinfrei (Autorinnen und
 * Autoren seit mehr als 70 Jahren verstorben). Typografische Anführungszeichen
 * und Gedankenstriche werden bei der Aufbereitung automatisch in tippbare
 * Zeichen umgewandelt.
 *
 * Neuen Text ergänzen: Objekt mit eindeutiger `id` an das Array anhängen.
 */
export const LIBRARY: readonly LibraryText[] = [
  {
    id: 'kafka-verwandlung',
    title: 'Die Verwandlung (Anfang)',
    author: 'Franz Kafka',
    year: '1915',
    content: `Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte, fand er sich in seinem Bett zu einem ungeheueren Ungeziefer verwandelt. Er lag auf seinem panzerartig harten Rücken und sah, wenn er den Kopf ein wenig hob, seinen gewölbten, braunen, von bogenförmigen Versteifungen geteilten Bauch, auf dessen Höhe sich die Bettdecke, zum gänzlichen Niedergleiten bereit, kaum noch erhalten konnte. Seine vielen, im Vergleich zu seinem sonstigen Umfang kläglich dünnen Beine flimmerten ihm hilflos vor den Augen.
»Was ist mit mir geschehen?«, dachte er. Es war kein Traum. Sein Zimmer, ein richtiges, nur etwas zu kleines Menschenzimmer, lag ruhig zwischen den vier wohlbekannten Wänden.`,
  },
  {
    id: 'grimm-froschkoenig',
    title: 'Der Froschkönig (Anfang)',
    author: 'Brüder Grimm',
    year: '1857',
    content: `In den alten Zeiten, wo das Wünschen noch geholfen hat, lebte ein König, dessen Töchter waren alle schön, aber die jüngste war so schön, daß die Sonne selber, die doch so vieles gesehen hat, sich verwunderte, sooft sie ihr ins Gesicht schien. Nahe bei dem Schlosse des Königs lag ein großer dunkler Wald, und in dem Walde unter einer alten Linde war ein Brunnen. Wenn nun der Tag recht heiß war, so ging das Königskind hinaus in den Wald und setzte sich an den Rand des kühlen Brunnens; und wenn sie Langeweile hatte, so nahm sie eine goldene Kugel, warf sie in die Höhe und fing sie wieder; und das war ihr liebstes Spielwerk.`,
  },
  {
    id: 'grimm-sterntaler',
    title: 'Die Sterntaler',
    author: 'Brüder Grimm',
    year: '1857',
    content: `Es war einmal ein kleines Mädchen, dem war Vater und Mutter gestorben, und es war so arm, daß es kein Kämmerchen mehr hatte, darin zu wohnen, und kein Bettchen mehr, darin zu schlafen, und endlich gar nichts mehr als die Kleider auf dem Leib und ein Stückchen Brot in der Hand, das ihm ein mitleidiges Herz geschenkt hatte. Es war aber gut und fromm. Und weil es so von aller Welt verlassen war, ging es im Vertrauen auf den lieben Gott hinaus ins Feld. Da begegnete ihm ein armer Mann, der sprach: »Ach, gib mir etwas zu essen, ich bin so hungrig.« Es reichte ihm das ganze Stückchen Brot und sagte: »Gott segne dir's«, und ging weiter.`,
  },
  {
    id: 'kant-aufklaerung',
    title: 'Was ist Aufklärung? (Anfang)',
    author: 'Immanuel Kant',
    year: '1784',
    content: `Aufklärung ist der Ausgang des Menschen aus seiner selbstverschuldeten Unmündigkeit. Unmündigkeit ist das Unvermögen, sich seines Verstandes ohne Leitung eines anderen zu bedienen. Selbstverschuldet ist diese Unmündigkeit, wenn die Ursache derselben nicht am Mangel des Verstandes, sondern der Entschließung und des Mutes liegt, sich seiner ohne Leitung eines andern zu bedienen. Sapere aude! Habe Mut, dich deines eigenen Verstandes zu bedienen! ist also der Wahlspruch der Aufklärung.`,
  },
  {
    id: 'goethe-erlkoenig',
    title: 'Erlkönig (1. und 2. Strophe)',
    author: 'Johann Wolfgang von Goethe',
    year: '1782',
    content: `Wer reitet so spät durch Nacht und Wind?
Es ist der Vater mit seinem Kind;
Er hat den Knaben wohl in dem Arm,
Er faßt ihn sicher, er hält ihn warm.
Mein Sohn, was birgst du so bang dein Gesicht? -
Siehst, Vater, du den Erlkönig nicht?
Den Erlenkönig mit Kron' und Schweif? -
Mein Sohn, es ist ein Nebelstreif.`,
  },
  {
    id: 'goethe-zauberlehrling',
    title: 'Der Zauberlehrling (1. Strophe)',
    author: 'Johann Wolfgang von Goethe',
    year: '1797',
    content: `Hat der alte Hexenmeister
Sich doch einmal wegbegeben!
Und nun sollen seine Geister
Auch nach meinem Willen leben.
Seine Wort' und Werke
Merkt' ich und den Brauch,
Und mit Geistesstärke
Tu' ich Wunder auch.
Walle! walle
Manche Strecke,
Daß, zum Zwecke,
Wasser fließe
Und mit reichem, vollem Schwalle
Zu dem Bade sich ergieße.`,
  },
  {
    id: 'heine-loreley',
    title: 'Die Loreley (1. und 2. Strophe)',
    author: 'Heinrich Heine',
    year: '1824',
    content: `Ich weiß nicht, was soll es bedeuten,
Daß ich so traurig bin;
Ein Märchen aus alten Zeiten,
Das kommt mir nicht aus dem Sinn.
Die Luft ist kühl und es dunkelt,
Und ruhig fließt der Rhein;
Der Gipfel des Berges funkelt
Im Abendsonnenschein.`,
  },
  {
    id: 'fontane-ribbeck',
    title: 'Herr von Ribbeck auf Ribbeck im Havelland (1. Strophe)',
    author: 'Theodor Fontane',
    year: '1889',
    content: `Herr von Ribbeck auf Ribbeck im Havelland,
Ein Birnbaum in seinem Garten stand,
Und kam die goldene Herbsteszeit
Und die Birnen leuchteten weit und breit,
Da stopfte, wenn's Mittag vom Turme scholl,
Der von Ribbeck sich beide Taschen voll,
Und kam in Pantinen ein Junge daher,
So rief er: »Junge, wiste 'ne Beer?«
Und kam ein Mädel, so rief er: »Lütt Dirn,
Kumm man röwer, ick hebb 'ne Birn.«`,
  },
  {
    id: 'schiller-buergschaft',
    title: 'Die Bürgschaft (1. Strophe)',
    author: 'Friedrich Schiller',
    year: '1798',
    content: `Zu Dionys, dem Tyrannen, schlich
Damon, den Dolch im Gewande:
Ihn schlugen die Häscher in Bande,
»Was wolltest du mit dem Dolche? sprich!«
Entgegnet ihm finster der Wüterich.
»Die Stadt vom Tyrannen befreien!«
»Das sollst du am Kreuze bereuen.«`,
  },
  {
    id: 'kafka-prozess',
    title: 'Der Proceß (Anfang)',
    author: 'Franz Kafka',
    year: '1925',
    content: `Jemand mußte Josef K. verleumdet haben, denn ohne daß er etwas Böses getan hätte, wurde er eines Morgens verhaftet. Die Köchin der Frau Grubach, seiner Zimmervermieterin, die ihm jeden Tag gegen acht Uhr früh das Frühstück brachte, kam diesmal nicht. Das war noch niemals geschehen. K. wartete noch ein Weilchen, sah von seinem Kopfkissen aus die alte Frau, die ihm gegenüber wohnte und die ihn mit einer an ihr ganz ungewöhnlichen Neugierde beobachtete, dann aber, gleichzeitig befremdet und hungrig, läutete er.`,
  },
];

export function findLibraryText(id: string): LibraryText | undefined {
  return LIBRARY.find((t) => t.id === id);
}
