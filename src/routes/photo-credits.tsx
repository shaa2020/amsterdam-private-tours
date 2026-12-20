import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { BRAND_NAME } from "@/config/site";

// Photos from Wikimedia Commons. Their licences require naming the author and licence.
const PHOTOS = [
  { file: "hero-amsterdam.jpg", place: "Keizersgracht, Amsterdam", author: "Massimo Catarinella", license: "CC BY-SA 3.0", src: "https://commons.wikimedia.org/wiki/File:KeizersgrachtReguliersgrachtAmsterdam.jpg" },
  { file: "zaanse-schans.jpg", place: "Zaanse Schans windmills", author: "Mustang Joe", license: "CC0", src: "https://commons.wikimedia.org/wiki/File:The_Windmills_of_Zaanse_Schans,_Netherlands.jpg" },
  { file: "volendam.jpg", place: "Volendam harbour", author: "Dennis G. Jarvis", license: "CC BY-SA 2.0", src: "https://commons.wikimedia.org/wiki/File:Netherlands-4372_-_Harbour_View_(11994984823).jpg" },
  { file: "keukenhof.jpg", place: "Keukenhof gardens", author: "Atamari", license: "CC BY-SA 4.0", src: "https://commons.wikimedia.org/wiki/File:Keukenhof_2018_DSC_0165.jpg" },
  { file: "tulip-fields.jpg", place: "Tulip fields, North Holland", author: "Ymblanter", license: "CC BY-SA 4.0", src: "https://commons.wikimedia.org/wiki/File:De_Cocksdorp_tulip_fields_2.jpg" },
  { file: "giethoorn.jpg", place: "Giethoorn", author: "CEphoto, Uwe Aranas", license: "CC BY-SA 3.0", src: "https://commons.wikimedia.org/wiki/File:Giethoorn_Netherlands_Channels-and-houses-of-Giethoorn-04.jpg" },
  { file: "delft.jpg", place: "Delft market square", author: "Michielverbeek", license: "CC BY-SA 4.0", src: "https://commons.wikimedia.org/wiki/File:Delft,_het_stadhuis_op_de_Markt_RM11901_foto8_2016-03-13_10.01.jpg" },
  { file: "kinderdijk.jpg", place: "Kinderdijk windmills", author: "Tarod", license: "CC BY-SA 3.0 NL", src: "https://commons.wikimedia.org/wiki/File:The_windmills_of_Kinderdijk.JPG" },
  { file: "amsterdam-canals.jpg", place: "Damrak, Amsterdam", author: "Basile Morin", license: "CC BY-SA 4.0", src: "https://commons.wikimedia.org/wiki/File:Colorful_canal_houses_at_golden_hour_in_Damrak_avenue_Amsterdam_the_Netherlands.jpg" },
  { file: "bruges.jpg", place: "Groenerei, Bruges", author: "Dietmar Rabich", license: "CC BY-SA 4.0", src: "https://commons.wikimedia.org/wiki/File:Br%C3%BCgge_(B),_Groenerei_--_2018_--_8493-7.jpg" },
  { file: "haarlem.jpg", place: "Windmill De Adriaan, Haarlem", author: "Joana Kruse", license: "CC BY-SA 4.0", src: "https://commons.wikimedia.org/wiki/File:De_Adriaan_-_Haarlem.jpg" },
  { file: "highway.jpg", place: "Dutch motorway", author: "Marc Ryckaert", license: "CC BY 3.0", src: "https://commons.wikimedia.org/wiki/File:A50_bij_Woeste_Hoeve_R01.jpg" },
];

export const Route = createFileRoute("/photo-credits")({
  head: () => ({
    meta: [
      { title: `Photo credits — ${BRAND_NAME}` },
      { name: "description", content: `Credits for the photos used on the ${BRAND_NAME} website.` },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "/photo-credits" }],
  }),
  component: PhotoCredits,
});

function PhotoCredits() {
  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-clip">
      <Nav />
      <main className="pt-[94px] md:pt-[118px] pb-20 md:pb-28">
        <div className="container-x max-w-4xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink leading-tight">Photo credits</h1>
          <p className="mt-3 text-body">
            Photos from Wikimedia Commons, used under the licences below and resized for this website.
          </p>
          <ul className="mt-10 grid sm:grid-cols-2 gap-6">
            {PHOTOS.map((p) => (
              <li key={p.file} className="flex gap-4 items-start">
                <img src={`/photos/${p.file}`} alt={p.place} loading="lazy" className="h-20 w-28 shrink-0 rounded-md object-cover bg-cloud" />
                <div className="min-w-0 text-[14px] leading-snug">
                  <p className="font-semibold text-ink">{p.place}</p>
                  <p className="text-body">
                    {p.author} · {p.license}
                  </p>
                  <a href={p.src} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                    Source
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </div>
  );
}
