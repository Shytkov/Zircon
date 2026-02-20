import { useState } from "react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import logo from "../../assets/8d8bd0617565c5210b9a0217fdedf25ce1a605a8.png";
import toothMascot from "../../assets/62b41797c98ee5ff8e6cc5a0737901e0087cf450.png";
import dentalClinic from "../../assets/62b41797c98ee5ff8e6cc5a0737901e0087cf450.png";
import clinicImage from "../../assets/111.jpg";
import {
  Phone,
  Mail,
  MapPin,
  Menu,
  X,
  Smile,
  Shield,
  Award,
  Clock,
  CheckCircle2,
  Sparkles,
  Crown,
  Hammer,
  Baby,
  Syringe,
  Stethoscope,
  Drill,
  Scan,
  Heart,
  Users,
  TrendingUp,
} from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Ďakujeme za vašu správu! Čoskoro vás budeme kontaktovať.");
    setFormData({ name: "", email: "", phone: "", message: "" });
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      setMobileMenuOpen(false);
    }
  };

  const navItems = [
    { id: "domov", label: "Domov" },
    { id: "sluzby", label: "Služby" },
    { id: "o-nas", label: "O nás" },
    { id: "kontakt", label: "Kontakt" },
  ];

  const servicesPreview = [
    {
      icon: <Smile className="size-10 text-[#ec4899]" />,
      title: "Estetická stomatológia",
      description: "Bielenie zubov, fazety a ďalšie služby pre váš krásny úsmev",
    },
    {
      icon: <Shield className="size-10 text-[#ec4899]" />,
      title: "Preventívna starostlivosť",
      description: "Pravidelné kontroly a profesionálne čistenie zubov",
    },
    {
      icon: <Award className="size-10 text-[#ec4899]" />,
      title: "Implantológia",
      description: "Moderné zubné implantáty s doživotnou zárukou",
    },
    {
      icon: <Clock className="size-10 text-[#ec4899]" />,
      title: "Pohotovostná starostlivosť",
      description: "Rýchla pomoc pri akútnych problémoch",
    },
  ];

  const allServices = [
    {
      icon: <Sparkles className="size-8 text-[#ec4899]" />,
      title: "Bielenie zubov",
      description:
        "Profesionálne bielenie zubov pre zářivý úsmev. Používame najmodernejšie metódy pre bezpečné a efektívne zosvetlenie zubov.",
    },
    {
      icon: <Crown className="size-8 text-[#ec4899]" />,
      title: "Zubné fazety",
      description:
        "Keramické fazety pre dokonalý vzhľad vašich zubov. Riešenie pre škvrny, medzery alebo nerovnosti.",
    },
    {
      icon: <Shield className="size-8 text-[#ec4899]" />,
      title: "Preventívna starostlivosť",
      description:
        "Pravidelné kontroly a profesionálna dentálna hygiena pre zdravé zuby a ďasná.",
    },
    {
      icon: <Hammer className="size-8 text-[#ec4899]" />,
      title: "Implantológia",
      description:
        "Moderné zubné implantáty ako náhrada chýbajúcich zubov. Trvalé a prírodné riešenie.",
    },
    {
      icon: <Drill className="size-8 text-[#ec4899]" />,
      title: "Konzervačná stomatológia",
      description:
        "Ošetrenie zubného kazu a zachovanie prirodzených zubov pomocou moderných materiálov.",
    },
    {
      icon: <Stethoscope className="size-8 text-[#ec4899]" />,
      title: "Protetika",
      description:
        "Zubné náhrady a korunky pre obnovenie funkcie a estetiky vašich zubov.",
    },
    {
      icon: <Syringe className="size-8 text-[#ec4899]" />,
      title: "Chirurgia",
      description:
        "Bezpečné chirurgické zákroky vrátane extrakcií a úpravy mäkkých tkanív.",
    },
    {
      icon: <Baby className="size-8 text-[#ec4899]" />,
      title: "Detská stomatológia",
      description:
        "Špeciálna starostlivosť o detské zuby v priateľskom a bezpečnom prostredí.",
    },
    {
      icon: <Scan className="size-8 text-[#ec4899]" />,
      title: "Diagnostika",
      description:
        "Moderná diagnostika pomocou digitálneho röntgenu a 3D skenov.",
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

  const values = [
    {
      icon: <Heart className="size-10 text-[#ec4899]" />,
      title: "Starostlivosť o pacienta",
      description:
        "Každý pacient je pre nás jedinečný. Poskytujeme individuálny prístup a starostlivosť.",
    },
    {
      icon: <Award className="size-10 text-[#ec4899]" />,
      title: "Kvalita",
      description:
        "Používame len osvedčené materiály a najmodernejšie technológie pre najlepšie výsledky.",
    },
    {
      icon: <Users className="size-10 text-[#ec4899]" />,
      title: "Sksený tím",
      description:
        "Náš tím tvorí kvalifikovaní lekári a sestry s dlhoročnou praxou a neustálym vzdelávaním.",
    },
    {
      icon: <TrendingUp className="size-10 text-[#ec4899]" />,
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

  const openingHours = [
    { day: "Pondelok", hours: "8:00 - 18:00" },
    { day: "Utorok", hours: "8:00 - 18:00" },
    { day: "Streda", hours: "8:00 - 18:00" },
    { day: "Štvrtok", hours: "8:00 - 18:00" },
    { day: "Piatok", hours: "8:00 - 16:00" },
    { day: "Sobota", hours: "9:00 - 13:00" },
    { day: "Nedeľa", hours: "Zatvorené" },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <div className="text-white py-2 px-4">
        <div className="container mx-auto flex flex-wrap justify-between items-center text-sm gap-2">
          <div className="flex items-center gap-4 flex-wrap">
            <a href="tel:+421123456789" className="flex items-center gap-2 hover:opacity-80">
              <Phone className="size-4" />
              <span>+421 123 456 789</span>
            </a>
            <a href="mailto:info@zirkon.sk" className="flex items-center gap-2 hover:opacity-80">
              <Mail className="size-4" />
              <span>info@zirkon.sk</span>
            </a>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="size-4" />
            <span>Moldava nad Bodvou, Slovensko</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-20">
            <button
              onClick={() => scrollToSection("domov")}
              className="flex items-center gap-2"
            >
              <img src={logo} alt="Zirkon" className="h-12" />
            </button>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className="text-gray-700 hover:text-[#ec4899] transition-colors"
                >
                  {item.label}
                </button>
              ))}
              <Button
                onClick={() => scrollToSection("kontakt")}
                className="bg-[#ec4899] hover:bg-[#db2777]"
              >
                Objednať sa
              </Button>
            </nav>

            {/* Mobile menu button */}
            <button
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav className="md:hidden py-4 border-t">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className="block w-full text-left py-2 text-gray-700 hover:text-[#ec4899] transition-colors"
                >
                  {item.label}
                </button>
              ))}
              <Button
                onClick={() => scrollToSection("kontakt")}
                className="w-full mt-4 bg-[#ec4899] hover:bg-[#db2777]"
              >
                Objednať sa
              </Button>
            </nav>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section id="domov" className="relative bg-gradient-to-br from-[#ffff] to-[#ffff] text-white">
          <div className="container mx-auto px-4 py-20 md:py-32">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h1 className="text-4xl md:text-6xl mb-6">
                  Váš úsmev je naša priorita
                </h1>
                <p className="text-xl mb-8 text-pink-50">
                  Poskytujeme komplexnú zubnú starostlivosť s dôrazom na kvalitu,
                  komfort a individuálny prístup ku každému pacientovi.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Button
                    onClick={() => scrollToSection("kontakt")}
                    size="lg"
                    className="bg-white text-[#ec4899] hover:bg-gray-100"
                  >
                    Objednať sa
                  </Button>
                  <Button
                    onClick={() => scrollToSection("sluzby")}
                    size="lg"
                    variant="outline"
                    className="border-white text-white hover:bg-white/10"
                  >
                    Naše služby
                  </Button>
                </div>
              </div>
              <div className="relative">
                <div className="rounded-2xl overflow-hidden bg-white shadow-2xl">
                  <img
                    src={clinicImage}
                    alt="Moderná zubná klinika Zirkon"
                    className="w-full h-[600px] object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services Preview Section */}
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
              {servicesPreview.map((service, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="mb-4">{service.icon}</div>
                    <h3 className="text-xl mb-2 text-gray-900">{service.title}</h3>
                    <p className="text-gray-600">{service.description}</p>
                  </CardContent>
                </Card>
              ))}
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
                      <CheckCircle2 className="size-6 text-[#ec4899] flex-shrink-0" />
                      <span className="text-lg text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="order-1 md:order-2">
                <div className="rounded-2xl overflow-hidden">
                  <img
                    src={toothMascot}
                    alt="Profesionálny tím Zirkon"
                    className="w-full h-[500px] object-contain bg-gradient-to-br from-pink-50 to-blue-50 p-8"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* All Services Section */}
        <section id="sluzby" className="py-20 bg-gray-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl mb-4 text-gray-900">
                Komplexné služby
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Poskytujeme komplexný rozsah stomatologických služieb s využitím
                najmodernejších technológií a postupov
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {allServices.map((service, index) => (
                <Card key={index} className="hover:shadow-xl transition-shadow">
                  <CardHeader>
                    <div className="mb-4">{service.icon}</div>
                    <CardTitle className="text-xl">{service.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">{service.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="o-nas" className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl mb-4 text-gray-900">O nás</h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Zubná klinika Zirkon je synonymom pre kvalitnú a modernú
                stomatológiu
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-12 items-center mb-20">
              <div>
                <h3 className="text-3xl mb-6 text-gray-900">Naša história</h3>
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
                </div>
              </div>
              <div>
                <div className="rounded-2xl overflow-hidden shadow-xl">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1695048441269-41b4d75351c0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsdGhjYXJlJTIwbWVkaWNhbCUyMGlsbHVzdHJhdGlvbnxlbnwxfHx8fDE3NzE2MDA0MjF8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                    alt="Úsmev pacienta"
                    className="w-full h-[400px] object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-20">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-4xl md:text-5xl text-[#0ea5e9] mb-2">
                    {stat.number}
                  </div>
                  <div className="text-gray-600">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Values */}
            <div className="mb-20">
              <div className="text-center mb-12">
                <h3 className="text-3xl mb-4 text-gray-900">Naše hodnoty</h3>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                  Tieto princípy nás vedú pri každodennej práci s našimi pacientmi
                </p>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {values.map((value, index) => (
                  <Card key={index} className="text-center hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex justify-center mb-4">{value.icon}</div>
                      <h4 className="text-xl mb-2 text-gray-900">{value.title}</h4>
                      <p className="text-gray-600">{value.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Equipment */}
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="order-2 md:order-1">
                <div className="rounded-2xl overflow-hidden shadow-xl">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1679741919483-acf704e00495?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZW50aXN0JTIwZ3JhcGhpYyUyMGRlc2lnbnxlbnwxfHx8fDE3NzE2MDA0MjF8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                    alt="Moderné zubné vybavenie"
                    className="w-full h-[400px] object-cover"
                  />
                </div>
              </div>
              <div className="order-1 md:order-2">
                <h3 className="text-3xl mb-6 text-gray-900">
                  Moderné vybavenie
                </h3>
                <div className="space-y-4 text-lg text-gray-700">
                  <p>
                    Naša klinika je vybavená najmodernejšími prístrojmi a
                    technológiami:
                  </p>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                      <div className="size-2 bg-[#ec4899] rounded-full mt-2 flex-shrink-0" />
                      <span>Digitálne röntgenové prístroje s minimálnym ožiarením</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="size-2 bg-[#ec4899] rounded-full mt-2 flex-shrink-0" />
                      <span>3D CT skener pre presné diagnostikovanie</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="size-2 bg-[#ec4899] rounded-full mt-2 flex-shrink-0" />
                      <span>Intraoralný skener pre bezpečné odtlačky</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="size-2 bg-[#ec4899] rounded-full mt-2 flex-shrink-0" />
                      <span>Laserové prístroje pre šetrné ošetrenie</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="kontakt" className="py-20 bg-gray-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl mb-4 text-gray-900">Kontakt</h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Sme tu pre vás. Neváhajte nás kontaktovať pre objednanie alebo
                akékoľvek otázky.
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-12 mb-20">
              {/* Contact Form */}
              <div>
                <h3 className="text-2xl mb-6 text-gray-900">
                  Napíšte nám správu
                </h3>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <Label htmlFor="name">Meno a priezvisko *</Label>
                    <Input
                      id="name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Telefón *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="message">Správa</Label>
                    <Textarea
                      id="message"
                      rows={5}
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      className="mt-2"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full bg-[#ec4899] hover:bg-[#db2777]"
                  >
                    Odoslať správu
                  </Button>
                </form>
              </div>

              {/* Contact Info */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="size-6 text-[#ec4899]" />
                      Adresa
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700">
                      Hlavná 123
                      <br />
                      045 01 Moldava nad Bodvou
                      <br />
                      Slovensko
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Phone className="size-6 text-[#ec4899]" />
                      Telefón
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <a
                      href="tel:+421123456789"
                      className="text-lg text-[#ec4899] hover:underline"
                    >
                      +421 123 456 789
                    </a>
                    <p className="text-sm text-gray-600 mt-1">
                      Volajte v pracovných dňoch 8:00 - 18:00
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Mail className="size-6 text-[#ec4899]" />
                      Email
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <a
                      href="mailto:info@zirkon.sk"
                      className="text-lg text-[#ec4899] hover:underline"
                    >
                      info@zirkon.sk
                    </a>
                    <p className="text-sm text-gray-600 mt-1">
                      Odpovieme do 24 hodín
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="size-6 text-[#ec4899]" />
                      Ordinačné hodiny
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {openingHours.map((item, index) => (
                        <div
                          key={index}
                          className="flex justify-between text-gray-700"
                        >
                          <span>{item.day}</span>
                          <span className={item.hours === "Zatvorené" ? "text-gray-400" : ""}>
                            {item.hours}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Map */}
            <div>
              <h3 className="text-3xl text-center mb-8 text-gray-900">
                Kde nás nájdete
              </h3>
              <div className="rounded-2xl overflow-hidden shadow-xl">
                <div className="bg-gray-200 h-[450px] flex items-center justify-center">
                  <div className="text-center text-gray-600">
                    <MapPin className="size-16 mx-auto mb-4" />
                    <p className="text-lg">
                      Hlavná 123, 045 01 Moldava nad Bodvou
                      <br />
                      <span className="text-sm">
                        (V skutočnej aplikácii tu bude interaktívna mapa)
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-r from-[#ec4899] to-[#db2777] text-white">
          <div className="container mx-auto px-4">
            <Card className="bg-white/10 backdrop-blur-sm border-0 text-white">
              <CardContent className="p-12 text-center">
                <h2 className="text-3xl md:text-4xl mb-4">Potrebujete akútnu pomoc?</h2>
                <p className="text-xl text-pink-50 mb-6">
                  V prípade naliehavého zubného problému nás kontaktujte telefonicky
                </p>
                <a
                  href="tel:+421123456789"
                  className="inline-flex items-center gap-2 bg-white text-[#ec4899] px-8 py-4 rounded-lg hover:bg-gray-100 transition-colors text-lg"
                >
                  <Phone className="size-5" />
                  +421 123 456 789
                </a>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white text-gray-900 border-t border-gray-200">
        <div className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <div className="mb-4">
                <img src={logo} alt="Zirkon" className="h-12" />
              </div>
              <p className="text-gray-600">
                Vaša zubná klinika pre kompletnú starostlivosť o zuby a úsmev.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Rýchle odkazy</h3>
              <ul className="space-y-2">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => scrollToSection(item.id)}
                      className="text-gray-600 hover:text-[#ec4899] transition-colors"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Kontakt</h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start gap-2">
                  <MapPin className="size-5 mt-0.5 flex-shrink-0" />
                  <span>Hlavná 123, 045 01 Moldava nad Bodvou</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="size-5 flex-shrink-0" />
                  <a href="tel:+421123456789" className="hover:text-[#ec4899]">
                    +421 123 456 789
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="size-5 flex-shrink-0" />
                  <a href="mailto:info@zirkon.sk" className="hover:text-[#ec4899]">
                    info@zirkon.sk
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-200 mt-8 pt-8 text-center text-gray-600">
            <p>&copy; 2026 Zirkon. Všetky práva vyhradené.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}