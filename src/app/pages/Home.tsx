import { Link } from "react-router";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { Smile, Shield, Award, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

export function Home() {
  const services = [
    {
      icon: <Smile className="size-10 text-[#0ea5e9]" />,
      title: "Estetická stomatológia",
      description: "Bielenie zubov, fazety a ďalšie služby pre váš krásny úsmev",
    },
    {
      icon: <Shield className="size-10 text-[#0ea5e9]" />,
      title: "Preventívna starostlivosť",
      description: "Pravidelné kontroly a profesionálne čistenie zubov",
    },
    {
      icon: <Award className="size-10 text-[#0ea5e9]" />,
      title: "Implantológia",
      description: "Moderné zubné implantáty s doživotnou zárukou",
    },
    {
      icon: <Clock className="size-10 text-[#0ea5e9]" />,
      title: "Pohotovostná starostlivosť",
      description: "Rýchla pomoc pri akútnych problémoch",
    },
  ];

  const features = [
    "Moderné vybavenie a technológie",
    "Skúsený tím odborníkov",
    "Bezbolestné ošetrenie",
    "Individuálny prístup",
    "Príjemné prostredie",
    "Flexibilné ordinačné hodiny",
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#0ea5e9] to-[#06b6d4] text-white">
        <div className="container mx-auto px-4 py-20 md:py-32">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-4xl md:text-6xl mb-6">
                Váš úsmev je naša priorita
              </h1>
              <p className="text-xl mb-8 text-blue-50">
                Poskytujeme komplexnú zubnú starostlivosť s dôrazom na kvalitu,
                komfort a individuálny prístup ku každému pacientovi.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button
                  asChild
                  size="lg"
                  className="bg-white text-[#0ea5e9] hover:bg-gray-100"
                >
                  <Link to="/kontakt">Objednať sa</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white text-white hover:bg-white/10"
                >
                  <Link to="/sluzby">Naše služby</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="rounded-2xl overflow-hidden shadow-2xl">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1762625570087-6d98fca29531?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBkZW50YWwlMjBjbGluaWMlMjBpbnRlcmlvcnxlbnwxfHx8fDE3NzE1MTkxMDJ8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                  alt="Moderná zubná klinika Zirkon"
                  className="w-full h-[400px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl mb-4 text-gray-900">
              Naše služby
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Ponúkame široký rozsah stomatologických služieb pre celú rodinu
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((service, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="mb-4">{service.icon}</div>
                  <h3 className="text-xl mb-2 text-gray-900">{service.title}</h3>
                  <p className="text-gray-600">{service.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="text-center mt-12">
            <Button
              asChild
              size="lg"
              className="bg-[#0ea5e9] hover:bg-[#0284c7]"
            >
              <Link to="/sluzby">
                Všetky služby
                <ArrowRight className="size-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <h2 className="text-3xl md:text-4xl mb-6 text-gray-900">
                Prečo si vybrať Zirkon?
              </h2>
              <p className="text-xl text-gray-600 mb-8">
                Sme moderná zubná klinika s dlhoročnými skúsenosťami a spokojnými
                pacientmi.
              </p>
              <ul className="space-y-4">
                {features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <CheckCircle2 className="size-6 text-[#0ea5e9] flex-shrink-0" />
                    <span className="text-lg text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="order-1 md:order-2">
              <div className="rounded-2xl overflow-hidden shadow-xl">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1770134223774-13b735e29201?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZW50aXN0JTIwc21pbGluZyUyMHByb2Zlc3Npb25hbHxlbnwxfHx8fDE3NzE1NzkxMzh8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                  alt="Profesionálny tím Zirkon"
                  className="w-full h-[500px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-[#0ea5e9] to-[#06b6d4] text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl mb-6">
            Pripravení na krásny úsmev?
          </h2>
          <p className="text-xl mb-8 text-blue-50 max-w-2xl mx-auto">
            Objednajte sa na konzultáciu a začnite svoju cestu k zdravým zubom
          </p>
          <Button
            asChild
            size="lg"
            className="bg-white text-[#0ea5e9] hover:bg-gray-100"
          >
            <Link to="/kontakt">Kontaktujte nás</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
