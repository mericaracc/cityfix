import type { Category } from '../types'

export type Lesson = {
  topic: string; category: Category; title: string; intro: string; body: string; alt: string
  source?: string; url?: string
}

export function lessons(bs: boolean): Lesson[] {
  return [
    {
      topic: 'access', category: 'accessibility',
      title: bs ? 'Ostavi rampu slobodnom' : 'Keep the crossing clear',
      alt: bs ? 'Automobil blokira rampu lijevo. Desno je prolaz slobodan.' : 'A car blocks a dropped kerb on the left. The crossing on the right is clear.',
      intro: bs ? 'Jedan parkirani automobil može prekinuti cijelu rutu.' : 'One parked car can cut off an entire route.',
      body: bs ? 'Prije parkiranja provjeri obje strane prelaza. Ostavi dovoljno prostora da osoba u kolicima može prići rampi i okrenuti se.' : 'Before parking, check where the pavement slopes down to the street. Leave the approach and the landing clear so a wheelchair user has room to turn.',
      source: 'Bath & North East Somerset', url: 'https://www.bathnes.gov.uk/sites/default/files/2018-10/dropped_kerb_0.pdf',
    },
    {
      topic: 'access', category: 'accessibility',
      title: bs ? 'Taktilne staze' : 'What the raised lines mean',
      alt: bs ? 'Bijeli štap na žutoj taktilnoj stazi.' : 'A white cane on a yellow strip of raised paving.',
      intro: bs ? 'Taktilne površine pomažu pri orijentaciji.' : 'A change in texture can signal a crossing or guide someone along a path.',
      body: bs ? 'Različiti uzorci prenose različite informacije slijepim i slabovidnim osobama. Ostavi stazu slobodnom kada parkiraš bicikl ili romobil.' : 'Blind and partially sighted pedestrians use different patterns underfoot to find their way. When parking a scooter or bike, leave the tactile strip clear.',
      source: 'UK Department for Transport', url: 'https://www.gov.uk/guidance/the-highway-code/rules-for-pedestrians-1-to-35',
    },
    {
      topic: 'community', category: 'accessibility',
      title: bs ? 'Prvo pitaj' : 'Ask before helping',
      alt: bs ? 'Dvije osobe razgovaraju.' : 'Two people talking face to face.',
      intro: bs ? '„Želite li pomoć?” je dobar početak.' : '“Would you like a hand?” is a good place to start.',
      body: bs ? 'Sačekaj odgovor. Ako osoba prihvati pomoć, pitaj kako možeš pomoći. Poštuj i odgovor „ne”.' : 'Give the person time to answer. If they accept, ask what would be useful and follow their lead. Respect a no, too.',
      source: 'United Nations', url: 'https://tajikistan.un.org/sites/default/files/2026-05/A5_Disability%20Inclusive%20Communications%20rev%202024_0.pdf#page=32',
    },
    {
      topic: 'environment', category: 'garbage',
      title: bs ? 'Kad je kanta puna' : 'When the bin fills up',
      alt: bs ? 'Vreće pored kante i čist prolaz.' : 'Bags beside a bin compared with a clear pavement.',
      intro: bs ? 'Vreće na pločniku sužavaju prolaz.' : 'A bag beside the bin takes space away from pedestrians.',
      body: bs ? 'Ponesi otpad do druge kante. U prijavi označi punu kantu i napiši da li je prolaz blokiran.' : 'Take your waste to another bin. Pin the overflowing one on the map and mention whether bags block the pavement.',
    },
    {
      topic: 'roads', category: 'roads',
      title: bs ? 'Rupa na cesti' : 'Pinpoint a pothole',
      alt: bs ? 'Oznaka karte iznad rupe na cesti.' : 'A map pin over a pothole beside a lane marking.',
      intro: bs ? 'Naziv ulice nije uvijek dovoljan.' : 'A street name alone can leave a lot of ground to cover.',
      body: bs ? 'Označi mjesto na karti i dodaj obližnji orijentir. Ako je rupa već prijavljena, podrži postojeću prijavu.' : 'Place the pin beside the nearest landmark and describe which side of the street is affected. Support an existing report if it matches.',
    },
    {
      topic: 'winter', category: 'icy_roads',
      title: bs ? 'Led na prijelazu' : 'Ice at a crossing',
      alt: bs ? 'Ledena površina na pješačkom prijelazu.' : 'A patch of ice across a zebra crossing.',
      intro: bs ? 'Vrijeme za Sarajevo ne opisuje svaki prijelaz.' : 'A citywide forecast cannot describe every crossing.',
      body: bs ? 'Prijavi led koji si primijetio. Dodaj vrijeme i stranu prijelaza. Razlikuj vlastito opažanje od prognoze.' : 'Report ice you actually noticed. Include the time and the side of the crossing. A weather estimate alone does not confirm ice on the ground.',
    },
    {
      topic: 'spaces', category: 'streetlights',
      title: bs ? 'Koja lampa ne radi?' : 'Which light is out?',
      alt: bs ? 'Ugašena i upaljena ulična lampa.' : 'An unlit streetlamp beside a working one.',
      intro: bs ? 'Jedna lampa ili cijeli niz?' : 'One broken lamp or a whole stretch of darkness?',
      body: bs ? 'U prijavu dodaj obližnju zgradu ili broj stuba ako je vidljiv. Napiši da li lampa treperi ili je ugašena.' : 'Include a nearby building or a pole number if visible. Mention whether the lamp flickers or stays dark, and how many lamps are affected.',
    },
    {
      topic: 'community', category: 'garbage',
      title: bs ? 'Čistimo zajedno' : 'Join a local cleanup',
      alt: bs ? 'Drveće i mjesto sastanka u parku.' : 'A meeting point beneath trees in a park.',
      intro: bs ? 'Pronađi akciju koja odgovara tvom rasporedu.' : 'Find a volunteer event that fits your schedule.',
      body: bs ? 'Otvori akcije, provjeri mjesto i vrijeme pa se prijavi. Ako ne možeš doći, otkaži učešće kako bi broj učesnika bio tačan.' : 'Check the meeting point and time in Community before joining. If your plans change, leave the event so the organizer has an accurate count.',
    },
    {
      topic: 'environment', category: 'garbage',
      title: bs ? 'Otpad uz rijeku' : 'Litter by the river',
      alt: bs ? 'Otpad na obali i čista obala.' : 'A littered riverbank beside a clean one.',
      intro: bs ? 'Na kojoj obali i kod kojeg mosta?' : 'Which bank, and near which bridge?',
      body: bs ? 'Označi obalu, a ne sredinu rijeke. Dodaj ime mosta ili staze kako bi ekipa našla lokaciju.' : 'Place the pin on the bank. Name the closest bridge or footpath and describe how far the litter extends.',
    },
    {
      topic: 'roads', category: 'roads',
      title: bs ? 'Poslije kiše' : 'After the rain',
      alt: bs ? 'Lokva uz rub ceste.' : 'A puddle covering the edge of a pavement.',
      intro: bs ? 'Da li lokva prekriva cijeli prolaz?' : 'Does the puddle cover the entire path?',
      body: bs ? 'Opiši širinu lokve, vrijeme opažanja i da li postoji slobodan prolaz. Ako primijetiš začepljen slivnik, označi ga.' : 'Describe when you saw the puddle and how much of the path is still usable. If a drain looks blocked, mark its location.',
    },
    {
      topic: 'winter', category: 'icy_roads',
      title: bs ? 'Snijeg ispred rampe' : 'Snow across a ramp',
      alt: bs ? 'Rampa prekrivena snijegom i očišćena rampa.' : 'Snow blocking a ramp compared with a cleared approach.',
      intro: bs ? 'Prolaz treba ostati slobodan do samog prijelaza.' : 'A cleared pavement can still end in a pile of snow.',
      body: bs ? 'Prijavi gdje je snijeg zatvorio prilaz i označi blokiran prolaz. Dodaj vrijeme opažanja jer se uslovi mijenjaju.' : 'Identify the blocked end of the ramp. Select “Passage blocked” in the report and include the time you noticed it.',
    },
    {
      topic: 'spaces', category: 'accessibility',
      title: bs ? 'Prostor uz klupu' : 'Space beside a bench',
      alt: bs ? 'Klupa na stazi i klupa sa slobodnim prilazom.' : 'A bench blocking a path compared with a clear route beside it.',
      intro: bs ? 'Ostavi prostor za kolica pored klupe.' : 'Leave room for a wheelchair or stroller beside the seat.',
      body: bs ? 'Ne ostavljaj bicikl na prolazu. Ako urbana oprema stalno zatvara stazu, prijavi prepreku i navedi kome otežava kretanje.' : 'Keep bikes off the approach. If fixed furniture blocks the route, describe the barrier and who has difficulty getting past.',
    },
  ]
}
