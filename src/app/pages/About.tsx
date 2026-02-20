import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { Award, Users, Heart, TrendingUp } from "lucide-react";
import { Card, CardContent } from "../components/ui/card";

export function About() {
  const values = [
    {
      icon: <Heart className="size-10 text-[#0ea5e9]" />,
      title: "Starostlivosť o pacienta",
      description:
        "Každý pacient je pre nás jedinečný. Poskytujeme individuálny prístup a starostlivosť, ktorú si zaslúžite.",
    },
    {
      icon: <Award className="size-10 text-[#0ea5e9]" />,
      title: "Kvalita",
      description:
        "Používame len osvedčené materiály a najmodernejšie technológie pre najlepšie výsledky.",
    },
    {
      icon: <Users className="size-10 text-[#0ea5e9]" />,
      title: "Skúsený tím",
      description:
        "Náš tím tvorí kvalifikovaní lekári a sestry s dlhoročnou praxou a neustálym vzdelávaním.",
    },
    {
      icon: <TrendingUp className="size-10 text-[#0ea5e9]" />,
      title: "Inovácia",
      description:
        "Sledujeme najnovšie trendy v stomatológii a investujeme do moderného vybavenia.",
    },
  ];

  const stats = [
    { number: "15+", label: "Rokov skúseností" },
    { number: "5000+", label: "Spokojných pacientov" },
    { number: "10+", label: "Odborníkov v tíme" },
    { number: "100%", label: "Spokojnosť" },
  ];

  return (
    <div>
      {/* Header */}
      <section className="bg-gradient-to-br from-[#0ea5e9] to-[#06b6d4] text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl mb-6">O nás</h1>
          <p className="text-xl text-blue-50 max-w-2xl mx-auto">
            Zubná klinika Zirkon je synonymom pre kvalitnú a modernú
            stomatológiu na Slovensku
          </p>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl mb-6 text-gray-900">
                Naša história
              </h2>
              <div className="space-y-4 text-lg text-gray-700">
                <p>
                  Zubná klinika Zirkon bola založená v roku 2011 s víziou
                  poskytovať najkvalitnejšiu zubnú starostlivosť v modernom a
                  príjemnom prostredí.
                </p>
                <p>
                  Za viac ako 15 rokov sme sa stali jednou z popredných zubných
                  kliník v regióne, kde sme pomohli tisíckam pacientov
                  dosiahnuť zdravý a krásny úsmev.
                </p>
                <p>
                  Naša klinika je vybavená najmodernejšou technológiou a náš
                  tím sa neustále vzdeláva v najnovších stomatologických
                  postupoch a technikách.
                </p>
                <p>
                  Veríme, že návšteva zubára by nemala byť stresujúca. Preto
                  kladieme veľký dôraz na príjemnú atmosféru a bezbolestné
                  ošetrenie.
                </p>
              </div>
            </div>
            <div>
              <div className="rounded-2xl overflow-hidden shadow-xl">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1612283105644-7ff66a3d5d8d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZW50YWwlMjB0ZWV0aCUyMHdoaXRlJTIwc21pbGV8ZW58MXx8fHwxNzcxNTk5NDQ4fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                  alt="Úsmev pacienta"
                  className="w-full h-[500px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl md:text-5xl text-[#0ea5e9] mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl mb-4 text-gray-900">
              Naše hodnoty
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Tieto princípy nás vedú pri každodennej práci s našimi pacientmi
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <Card key={index} className="text-center hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex justify-center mb-4">{value.icon}</div>
                  <h3 className="text-xl mb-2 text-gray-900">{value.title}</h3>
                  <p className="text-gray-600">{value.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Equipment Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <div className="rounded-2xl overflow-hidden shadow-xl">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1642844819197-5f5f21b89ff8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZW50YWwlMjBlcXVpcG1lbnQlMjBtb2Rlcm58ZW58MXx8fHwxNzcxNTMwNDI4fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                  alt="Moderné zubné vybavenie"
                  className="w-full h-[500px] object-cover"
                />
              </div>
            </div>
            <div className="order-1 md:order-2">
              <h2 className="text-3xl md:text-4xl mb-6 text-gray-900">
                Moderné vybavenie
              </h2>
              <div className="space-y-4 text-lg text-gray-700">
                <p>
                  Naša klinika je vybavená najmodernejšími prístrojmi a
                  technológiami:
                </p>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <div className="size-2 bg-[#0ea5e9] rounded-full mt-2 flex-shrink-0" />
                    <span>Digitálne röntgenové prístroje s minimálnym ožiarením</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="size-2 bg-[#0ea5e9] rounded-full mt-2 flex-shrink-0" />
                    <span>3D CT skener pre presné diagnostikovanie</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="size-2 bg-[#0ea5e9] rounded-full mt-2 flex-shrink-0" />
                    <span>Intraoralný skener pre bezpečné odtlačky</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="size-2 bg-[#0ea5e9] rounded-full mt-2 flex-shrink-0" />
                    <span>Laserové prístroje pre šetrné ošetrenie</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="size-2 bg-[#0ea5e9] rounded-full mt-2 flex-shrink-0" />
                    <span>Moderné bieliace systémy</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}