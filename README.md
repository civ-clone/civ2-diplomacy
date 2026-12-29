# @civ-clone/civ2-diplomacy

Civilization II's diplomacy, as the original plays it (OpenCiv2 `src/auto/diplomacy.cpp`, the Classic behaviour, bugs
included: `civ2-enhanced` holds the fixes), built on `base-diplomacy` with the `civ2-diplomacy:` prefix.

## Talks (`lib/talks`)

A meeting between a computer player and a person, whoever opens it (`Negotiation#initiator()`):

- **The audience.** A person is turned away on a turn war was declared between them, or when the computer player's
  patience is spent and they've met this turn. A computer player's own audience, as it opens, ends any ceasefire
  between them (it is re-granted only if the talks make one; if nothing takes its place, `:ceasefire-expired` says so
  as the talks end) and resets its patience. It sends its emissary only when
  it has business (its agenda has something to offer, demand or say, or its aggression is held back by the person's
  Great Wall or United Nations) or the two have had no contact; otherwise it ends
  the talks before the person sees anything, and the audience still counts as held.
- **The greeting.** Received, its emissary greets the person, then speaks of its nuclear weapons if it has any, and of
  the person's if they have some (unless they showed it them before and the two aren't at peace).
- **Its business, in the original's order:** an exchange of advances; a call to fight its war target; tribute in gold,
  or else an advance; an ally that didn't pay dismissed; war; an alliance (with its solidarity against a common enemy);
  a ceasefire at war; peace. A refused ceasefire or peace is overruled by its Great Wall or United Nations, forced on a
  person whose Senate steps in, or perhaps sweetened. Then its welcome, or once a treaty was made, the person's worst
  betrayal of another civilization (a `Dialogues/Denunciation`, which names it).
- **The person's menu** (`diplo_proposal_menu`), each entry allowed by a `ProposalAvailable` rule: an alliance, peace,
  help from an ally, tribute (below the Republic), withdrawal, cancelling an alliance, an exchange of advances, war on a
  third player, sharing maps, and gifts of advances, gold or a unit.
- **The answers**, from the original's formulas (`lib/formulas`): the alliance score, the peace flags, the tribute paid
  out of fear, the price and distrust of a war on a third player, the price of an advance sold instead of exchanged,
  the map gate (allied or a map wonder, attitude 25 or less, Map Making on both sides). Before signing, a computer
  player may ask for an advance or gold, then for war on its target.
- **Patience** (`diplo_patience_limit`): 2, 3 when warm, 1 less when cold, more at peace or allied and with the
  person's Eiffel Tower, 2 at war; each proposal spends 1, tribute and an ally's help all of it, gifts give some back,
  shared maps cost 2 more; it recovers 1 every third turn. The menu is offered once even with none left; spent, the
  computer player says it has no more time and ends the talks.

Two computer players don't talk: they meet when their units do (`Rules/civsMeet`, `diplo_civs_meet`): advances swapped and peace, an alliance against a third, or war, with a person allied to either called to help.

An add-on with players of its own kind can keep a pair out of all this with a `ConductsDiplomacy` rule that answers
`false` for them (`Rules/ConductsDiplomacy`): they are only ever in contact, and hold no talks, meetings, border
incidents or audiences, and neither names the other in its talks with someone else. What one does to the other, an
attack or a war declared, still breaks their treaty and still costs what it costs with anyone.

## What the talks agree (`lib/proposals`, `lib/rules/terms`)

Every proposal puts a `core-deal` `Deal`, made in `lib/proposals`: a treaty is a term each way, a tribute, a gift or a
sale is what each side hands over, an exchange leaves the person to pick, and a concession carries the treaty or the
war it comes with. An ask says which proposal it is `about`. A computer player that gives what it chooses to (tribute,
an ally's help) accepts with that deal in place of the one put.

The steps have ids, so an add-on can replace them: `civ2-diplomacy:negotiation/step/computer`, and one for each of the
person's choices, `civ2-diplomacy:negotiation/step/person/<n>`.

`termRules` are this game's rules for the terms (`civ2-diplomacy:deal/…`): which may be put in its talks, the order
things are handed over in, and what else comes of each, such as the reputation an alliance cancelled costs or a war for
hire being found out. The terms' own effects are the `base-deal-term-*` packages', which `registerTerms(game)` adds for
a game that hasn't got them. A deal that can't be carried out lapses, and the talks end.

What nobody agreed to isn't in a deal, and is still the `Resolved` rules': a treaty signed over a refusal (the Great
Wall, the United Nations), the ceasefire that comes with tribute, units pulled back with a refusal.

## Attitude and reputation (`lib/relations`)

`attitude(registries)` (0 the warmest to 100 the coldest, per direction) and `reputation(registries)` (0 the best),
with `attitudeBands`/`attitudeLevel`, `effectiveReputation`, `madeToDeclareWar` and `clearVendettasAgainst`, are the
one way other civ2-\* packages read and change them.

- **Attitude** starts when contact is made (10 to 89 between computer players; 10 + 5 × level + 0 to 79, at most 75,
  toward a person), changes with what is said and done in talks (`Accepted` and `Declined`, by proposal class), war
  (made to declare it: 100 both ways), a nuclear strike (+100), and drifts each turn (`ATTITUDE_DRIFT_RULE`): as the
  original, with no border incident the drift starts from a stale value that pins it at 100 (B3).
- **Reputation** is lost through `DeclaredWar`: a broken ceasefire or peace 1 (none on Chieftain or with the Eiffel
  Tower), 1 more for the top power on its own initiative, twice over when the peace still carried a ceasefire; a broken
  alliance 1, and 1 more on its own; cancelling an alliance in talks 1 always. A computer player's threats cost none.
  It recovers 1 every 24 × (level + 1) turns while above 1 (with the Eiffel Tower every 12 × and to 0). A person whose
  reputation is above three times its wars + 3 is ganged up on.

## The Senate (`lib/senate`)

A `SenateIntervenes` rule (`SENATE_RULE`): a Republic's or Democracy's Senate stands aside when the turn's roll is under
15 × the other's reputation (+25 after a sneak attack, +50 with the United Nations, at most 75); otherwise a Democracy's
steps in, and a Republic's only while in session (one turn in three it changes). The roll and the session are saved
(`SenateRecord`). base-diplomacy's `Readers.hasSenate` asks it. A scandal (`senateScandal`) tells the `SenateScandal`
rules, for whoever brings the government down.

## Espionage (`lib/espionage`, `lib/rules/espionage`)

- **`espionageIncident(dependencies, perpetrator, victim, random, { theft, engine })`** (`diplo_espionage_incident`,
  `diplomacy.cpp:5209-5320`): nothing at war; 20 colder with no treaty; under a treaty, a person who is the victim is
  offered war or the end of the alliance (`incidentOfferAccepted`), unless the perpetrator is Fundamentalist; a person
  who is the perpetrator, against a computer player, declares war as if of its own accord (`diplo_declare_war(civ, civ2, -1)`: reputation and credit, attitudes left alone), or with an alliance
  has it cancelled, unless it is Fundamentalist ("terror": a vendetta and 10 colder) or an ally stealing while it knows
  fewer advances (5 to 19 colder, nothing broken); then its Senate may fall (`senateScandal`: Democracy always, a
  Republic one time in two). Returns the outcome and emits `civ2-diplomacy:espionage-incident` (perpetrator, victim,
  outcome); a scandal's notice is the `SenateScandal` rule's (civ2-government emits `civ2-government:senate-scandal`).
- **`AgentLost`** (`civ2-diplomacy:agent-lost/espionage-incident`): an agent removed after stealing an advance,
  industrial sabotage or poisoning water (not one caught before it) raises an incident with the city's owner, unless
  that is the barbarians.
- **The offer to a person who is the victim** is kept as our own treaty bit (`INCIDENT_OFFERED`, in the saved
  `TreatyFlagsRecord`): `incidentOffered`, `incidentOfferAccepted` (refused, `false`, with no offer or below a ceasefire) and
  `incidentOfferDeclined`. Any war between the two (declared or forced) and any treaty signed between them answer it
  (`civ2-diplomacy:interaction/created/treaty-answers-incident`).
- **`forceWar(dependencies, player, enemy)`** (`diplo_force_war`, `:6861-6887`): the war an attack or a capture across a
  treaty makes (an alliance counts, as the original's peace bit is set beside it: a person's ally is cancelled by a
  declaration first), both attitudes 100, this turn's war both ways
  (`WAR_THIS_TURN`, `:4168-4170`), a sneak attack marked once (it returns whether, so a battle can call
  `alliesJoinWar`).
- **`incited(dependencies, inciter, victim, doubled, random, options)`**: at the plain price an incident and a forced
  war; at the doubled price, offered only under a treaty, the victim holds a vendetta instead
  (`unit_spy.cpp:835-846`, `city.cpp:5404`). The founder and the capture's `INCIDENT` are the city's.
- **`nuclearDeviceDiscovered(dependencies, player, engine?)`** (`unit_spy.cpp:705-712`): every other civilization is
  100 colder and at war with it, with no reputation lost; one it hasn't met keeps a `NuclearDeviceRecord` (saved;
  keyed on that civilization alone, so nobody counts as met) and both apply when they meet
  (`civ2-diplomacy:interaction/created/nuclear-device`, `Low`, after the attitude is seeded). A civilization
  destroyed drops those it holds or is owed (`civ2-diplomacy:player/defeated/nuclear-device`). The roll (½, a veteran ¼, never a Fundamentalist) is
  the mission's.
- **`holdVendetta(dependencies, holder, against)`**, and **`dependenciesOf(game)`** (`lib/dependenciesOf`) for callers
  in other packages.

## The start of each turn (`lib/rules/turnStart`)

Turn bits cleared; the Senate's roll; patience; a computer player breaking a treaty it means to (`TREATY_BREAKING_RULE`,
silently, B37); a ceasefire ending at the computer player's next audience, after 15 turns without contact or an
incident (`civ2-diplomacy:ceasefire-expired`, `civ2-diplomacy:audience-due`); computer pairs (tribute marks, aggressor
marks lapsing every 32 turns, contact lapsing after 16 turns without meeting, allies swapping advances every 8); the
border incidents (`BORDER_INTRUDERS_RULE`, the first intruded square of each city, B4; a repeat at peace means a demand
to withdraw at the next audience); the attitude drift; ganging up on the person who leads the world; reputation
recovering.

## The space race (`lib/spaceRace`, `lib/rules/launch`)

- **Ganging up on a launch:** above King, a person whose spaceship has launched is the one the computer players gang up
  on, at any turn and whoever leads the world (`gangUpLeader`, `civ.cpp:3119-3129`). Every gang-up also counts the
  space race being on (the Apollo Program built, or a person knowing Space Flight: `raceActive`) as a reason, beside
  the person's reputation and a vendetta. A computer player that has launched itself means to break its ceasefire or
  peace every time, and above King its alliance too (`civ.cpp:3141-3163`).
- **Overtaken** (`civ2-diplomacy:spaceship/launch/overtaken`, a core-spaceship `Launch` rule): a person's ship that
  will arrive before a computer player's already in flight (`spaceship_launch`, `spaceship.cpp` ~1600). Below
  Emperor, that computer player summons the person to talks (`INCIDENT`) on Chieftain or Warlord or when the person's
  reputation is spotless, and otherwise means to break its treaty. From Emperor it breaks its ceasefire or peace there
  and then, without a word, as the aggressor for long; an ally means to break the alliance. Arrival years are
  civ2-spaceship's.

## Treaties

Ceasefires and alliances are base-diplomacy's. A person's victim's allies join the war (100 colder). Cancelling an
alliance sends both sides' units home. On Chieftain a person is given an embassy after talks. Talks and embassies make
contact.

## Saves

Load these with the game's saveable classes: `Records/TreatyFlagsRecord`, `Records/SenateRecord`,
`Records/CallForHelpRecord`, `Records/BorderRecord`, `Records/WarnedUnitsRecord` and `Dialogues/Denunciation`, with
base-diplomacy's `PatienceRecord` and `LastContactRecord`, core-diplomacy's three records, and library-diplomacy's
proposals.

## Events

`civ2-diplomacy:refusal-overruled`, `:alliance-cancelled`, `:units-withdrawn`, `:maps-shared`, `:senate-forced-treaty`,
`:war-declared`, `:ally-joins-war`, `:ceasefire-expired`, `:audience-due`, `:treaty-broken` (civ2-enhanced only),
`:computers-made-peace`, `:computers-went-to-war`, `:contact-lapsed`. Dialogue keys are in `DIALOGUE`.

An audience asked for (`:audience-due`) is also marked in the saved treaty flags (`AUDIENCE_DUE`, `lib/audiences`)
until the computer player's talks with the person open, so a host can ask `audiencesDue(dependencies, person)` after a
load for those it hasn't held.

## Not here, or not as the original

- **Audiences:** the computer player asks for its audience (`Initiate`) before it decides whether it has business,
  where the original asks for the emissary at its first piece of business. Without an emissary, the original's
  Senate may still force a treaty on a person at war or feared (`diplo_meet_senate_forces_treaty`); here it doesn't.
  Until the hosts open an audience on `civ2-diplomacy:audience-due`, the turn-start rule ends a lapsed ceasefire
  itself, so that audience can't re-grant it.
- **The greeting:** the original adds the line about its nuclear weapons to the greeting's own box; here it's the next
  line.
- **Patience** is kept per pair; the original keeps one count per computer player.
- **Border incidents:** a unit's warning mark (`UNITF_BORDER_WARNED`) is saved by the unit's id, and forgotten one turn
  in four by `(turn ^ unit) & 3`, with a number made from the id for the original's unit slot. The counted mark
  (`UNITF_BORDER_INTRUDER`) lasts the turn and isn't saved. The violators' demand to withdraw is made at the computer
  player's next audience (`WITHDRAWAL_DEMANDED`) rather than at once; the units it counted are saved for it.
- **Calls for help** (`diplo_ally_demand_help`) likewise wait for the next audience (`CallForHelpRecord`).
- **Computer players meeting** decide at most once per pair each turn, when their land units meet on land; the original
  decides at every meeting. Which pairs met this turn is a turn bit of our own (`COMPUTERS_MET`), saved. They make
  contact only this way: base-diplomacy's contact rule is replaced by one for a person's units, and a computer
  player's unit meeting a person's makes contact whenever it is lost. A unit on land beside a city with no units in it
  makes contact with the city's owner too, whoever plays either (`unit_reveal_surroundings_adjacent`), as it moves or is
  made; the original also does so as a unit is activated. Losing contact removes the pair's `Contact`,
  allies' too, as the original clears the bit.
- **Wonders:** the blocking-wonder refusal of an exchange reads the wonder the computer player is building, but doesn't
  compare the players' wonders in the wonder's group of seven.
- **A computer player's sneak attack on a person** brings the person's computer allies in (`diplo_allies_join_war`)
  only where the war is made: `lib/alliances`'s `alliesJoinWar(registries, victim, attacker)` is for civ2-unit's forced
  war to call after the first attack.
- **An advance's worth** (`ai_advance_value`): RULES.TXT's value and civilized modifier, the University/Computers and
  Invention/Industrialization terms, nobody knowing it, and the advances it leads to. Left out: the shift toward
  militaristic of a computer player at war with a person ahead of it on a shared land mass; expansion by sea; the Port
  Facility's ships; the Aqueduct and Sewer sizes; the tribe's own preferences; the computer players' bonus terms.
- **The space race in the evaluation and the war price** (`ai_spaceship_race_behind`), scenarios and the bloodlust
  option; the nuclear threat mark the evaluation sets.
- **A treaty broken (B37)** ends for both sides here, as civ-clone keeps one treaty per pair; the original's person still
  reads it (`BROKEN` and `AGGRESSOR_LONG` are kept as the original sets them). Classic only leaves it unannounced.
- **A person offered war after an incident** (`'offered'`) is asked at once in the original; here the offer is kept
  (`INCIDENT_OFFERED`) until the person answers (`incidentOfferAccepted`, `incidentOfferDeclined`). Espionage sets no `INCIDENT` (the
  original's `diplo_espionage_incident` doesn't either: a capture and a nuclear threat do).
