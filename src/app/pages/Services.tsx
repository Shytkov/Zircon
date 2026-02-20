import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  Sparkles,
  Shield,
  Hammer,
  Baby,
  Syringe,
  Stethoscope,
  Crown,
  Drill,
  Scan,
} from "lucide-react";

export function Services() {
  const services = [
    {
      icon: <Sparkles className="size-8 text-[#0ea5e9]" />,
      title: "Bielenie zubov",
      description:
        "Profesionálne bielenie zubov pre zářivý úsmev. Používame najmodernejšie metódy pre bezpečné a efektívne zosvetlenie zubov až o niekoľko odtieňov.",
      items: [
        "Kancelárske bielenie",
        "Domáce bielenie",
        "Kombinácia oboch metód",
      ],
    },
    {
      icon: <Crown className="size-8 text-[#0ea5e9]" />,
      title: "Zubné fazety",
      description:
        "Keramické fazety pre dokonalý vzhľad vašich zubov. Riešenie pre škvrny, medzery alebo nerovnosti.",
      items: [
        "Porcelánové fazety",
        "Kompozitné fazety",
        "Minimálne invazívne",
      ],
    },
    {
      icon: <Shield className="size-8 text-[#0ea5e9]" />,
      title: "Preventívna starostlivosť",
      description:
        "Pravidelné kontroly a profesionálna dentálna hygiena pre zdravé zuby a ďasná.",
      items: [
        "Dentálna hygiena",
        "Fluoridácia",
        "Kontrolné prehliadky",
      ],
    },
    {
      icon: <Hammer className="size-8 text-[#0ea5e9]" />,
      title: "Implantológia",
      description:
        "Moderné zubné implantáty ako náhrada chýbajúcich zubov. Trvalé a prírodné riešenie.",
      items: [
        "Jednozubové implantáty",
        "Viacnásobné implantáty",
        "Komplexná sanácia",
      ],
    },
    {
      icon: <Drill className="size-8 text-[#0ea5e9]" />,
      title: "Konzervačná stomatológia",
      description:
        "Ošetrenie zubného kazu a zachovanie prirodzených zubov pomocou moderných materiálov.",
      items: [
        "Plomby",
        "Ošetrenie koreňových kanálikov",
        "Estetické rekonštrukcie",
      ],
    },
    {
      icon: <Stethoscope className="size-8 text-[#0ea5e9]" />,
      title: "Protetika",
      description:
        "Zubné náhrady a korunky pre obnovenie funkcie a estetiky vašich zubov.",
      items: [
        "Fixné náhrady",
        "Snímateľné protézy",
        "Kombinované práce",
      ],
    },
    {
      icon: <Syringe className="size-8 text-[#0ea5e9]" />,
      title: "Chirurgia",
      description:
        "Bezpečné chirurgické zákroky vrátane extrakcií a úpravy mäkkých tkanív.",
      items: [
        "Extrakcia zubov",
        "Odstránenie zubov múdrosti",
        "Predprotetická chirurgia",
      ],
    },
    {
      icon: <Baby className="size-8 text-[#0ea5e9]" />,
      title: "Detská stomatológia",
      description:
        "Špeciálna starostlivosť o detské zuby v priateľskom a bezpečnom prostredí.",
      items: [
        "Preventívne ošetrenie",
        "Liečba mliečnych zubov",
        "Fluoridácia",
      ],
    },
    {
      icon: <Scan className="size-8 text-[#0ea5e9]" />,
      title: "Diagnostika",
      description:
        "Moderná diagnostika pomocou digitálneho röntgenu a 3D skenov.",
      items: [
        "Digitálne röntgenové snímky",
        "3D CT vyšetrenie",
        "Intraoralný skener",
      ],
    },
  ];

  return (
    <div>
      {/* Header */}
      <section className="bg-gradient-to-br from-[#0ea5e9] to-[#06b6d4] text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl mb-6">
            Naše služby
          </h1>
          <p className="text-xl text-blue-50 max-w-2xl mx-auto">
            Poskytujeme komplexný rozsah stomatologických služieb s využitím
            najmodernejších technológií a postupov
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <Card key={index} className="hover:shadow-xl transition-shadow">
                <CardHeader>
                  <div className="mb-4">{service.icon}</div>
                  <CardTitle className="text-2xl">{service.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">{service.description}</p>
                  <ul className="space-y-2">
                    {service.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-gray-700">
                        <div className="size-1.5 bg-[#0ea5e9] rounded-full" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Additional Info */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl mb-6 text-gray-900">
              Potrebujete poradiť?
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              Nie ste si istí, ktorú službu potrebujete? Radi vám poradíme a
              vytvoríme individuálny plán liečby presne pre vaše potreby.
            </p>
            <a
              href="tel:+421123456789"
              className="inline-flex items-center gap-2 bg-[#0ea5e9] text-white px-8 py-4 rounded-lg hover:bg-[#0284c7] transition-colors"
            >
              Zavolajte nám: +421 123 456 789
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
