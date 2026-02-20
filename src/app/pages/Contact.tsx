import { Phone, Mail, MapPin, Clock } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { useState } from "react";

export function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real application, this would send the form data to a server
    alert("Ďakujeme za vašu správu! Čoskoro vás budeme kontaktovať.");
    setFormData({ name: "", email: "", phone: "", message: "" });
  };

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
    <div>
      {/* Header */}
      <section className="bg-gradient-to-br from-[#0ea5e9] to-[#06b6d4] text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl mb-6">Kontakt</h1>
          <p className="text-xl text-blue-50 max-w-2xl mx-auto">
            Sme tu pre vás. Neváhajte nás kontaktovať pre objednanie alebo
            akékoľvek otázky.
          </p>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div>
              <h2 className="text-3xl mb-6 text-gray-900">
                Napíšte nám správu
              </h2>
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
                  className="w-full bg-[#0ea5e9] hover:bg-[#0284c7]"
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
                    <MapPin className="size-6 text-[#0ea5e9]" />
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
                    <Phone className="size-6 text-[#0ea5e9]" />
                    Telefón
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <a
                    href="tel:+421123456789"
                    className="text-lg text-[#0ea5e9] hover:underline"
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
                    <Mail className="size-6 text-[#0ea5e9]" />
                    Email
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <a
                    href="mailto:info@zirkon.sk"
                    className="text-lg text-[#0ea5e9] hover:underline"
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
                    <Clock className="size-6 text-[#0ea5e9]" />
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
        </div>
      </section>

      {/* Map Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl text-center mb-8 text-gray-900">
            Kde nás nájdete
          </h2>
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
      </section>

      {/* Emergency Contact */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <Card className="bg-gradient-to-r from-[#0ea5e9] to-[#06b6d4] text-white border-0">
            <CardContent className="p-12 text-center">
              <h2 className="text-3xl mb-4">Potrebujete akútnu pomoc?</h2>
              <p className="text-xl text-blue-50 mb-6">
                V prípade naliehavého zubného problému nás kontaktujte telefonicky
              </p>
              <a
                href="tel:+421123456789"
                className="inline-flex items-center gap-2 bg-white text-[#0ea5e9] px-8 py-4 rounded-lg hover:bg-gray-100 transition-colors text-lg"
              >
                <Phone className="size-5" />
                +421 123 456 789
              </a>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}