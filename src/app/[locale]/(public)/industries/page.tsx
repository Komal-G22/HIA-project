import React from 'react';
import Link from 'next/link';
import {
  Factory,
  Wrench,
  Car,
  UtensilsCrossed,
  Truck,
  Cpu,
  Layers,
  Zap,
  Droplets,
  Recycle,
  Building,
  MapPin,
  Clock,
  ArrowRight,
  Info,
  Calendar,
} from 'lucide-react';

export default function IndustriesPage() {
  const sectors = [
    {
      name: 'Manufacturing & Heavy Machinery',
      icon: Factory,
      description: 'Precision machining units, press tooling, machine tool fabrication, heavy industrial enclosures, and capital equipment.',
      unitsCount: '120+ Units (Estimated)',
      keyProducts: 'CNC parts, hydraulic presses, molds, conveyor systems',
      color: 'border-l-royal-700',
    },
    {
      name: 'Engineering & Structural Fabrication',
      icon: Wrench,
      description: 'Pre-engineered steel buildings (PEB), structural trusses, industrial cranes, pressure vessels, and metal processing.',
      unitsCount: '85+ Units (Estimated)',
      keyProducts: 'Heavy steel beams, storage tanks, boiler equipment',
      color: 'border-l-navy-900',
    },
    {
      name: 'Automotive & Auto Components',
      icon: Car,
      description: 'Tier-1 and Tier-2 OEM component suppliers, robotic welding lines, chassis assemblies, sheet metal stampings, and fasteners.',
      unitsCount: '90+ Units (Estimated)',
      keyProducts: 'Brake assemblies, stamped panels, precision shafts, wiring harnesses',
      color: 'border-l-lime-dark',
    },
    {
      name: 'Food & Beverage Processing',
      icon: UtensilsCrossed,
      description: 'Agro-processing units, fruit pulp canning, automated spice processing, grain packaging, and food-grade clean cold storage.',
      unitsCount: '45+ Units (Estimated)',
      keyProducts: 'Packaged food staples, pulp extracts, organic processed spices',
      color: 'border-l-amber-600',
    },
    {
      name: 'Logistics, Warehousing & Supply Chain',
      icon: Truck,
      description: 'Grade-A industrial distribution hubs, 3PL supply chain fulfillment, hazardous cargo transit, and bonded logistics parks.',
      unitsCount: '50+ Facilities (Estimated)',
      keyProducts: 'Multi-temperature warehousing, fleet transit hubs',
      color: 'border-l-blue-600',
    },
    {
      name: 'IT, Telecom & Digital Hardware',
      icon: Cpu,
      description: 'Industrial automation instrumentation, telecom tower sub-assemblies, electronic testing enclosures, and IoT device assembly.',
      unitsCount: '30+ Units (Estimated)',
      keyProducts: 'Industrial sensors, power supplies, telecom cabinets',
      color: 'border-l-indigo-600',
    },
    {
      name: 'Chemicals, Polymers & Packaging',
      icon: Layers,
      description: 'Industrial polymers, biodegradable packaging films, anti-corrosive coatings, specialty resins, and corrugated containers.',
      unitsCount: '40+ Units (Estimated)',
      keyProducts: 'Packaging films, industrial polybags, masterbatches',
      color: 'border-l-teal-600',
    },
  ];

  const timeline = [
    {
      phase: 'Phase 1 Notification & Groundwork',
      year: '2006–2008 (Sample Timeline)',
      details: 'Initial acquisition of 600 acres by KIADB. Early light engineering and forging industries establish foundational factories.',
    },
    {
      phase: 'Phase 2 Expansion & Heavy Sector Allotment',
      year: '2012–2015 (Sample Timeline)',
      details: 'Acquisition of over 1,200 additional acres. Influx of automotive tier-1 manufacturers and heavy fabrication plants along Main Spine Road.',
    },
    {
      phase: 'Phase 3 Multi-Sector Industrial Park',
      year: '2018–2022 (Sample Timeline)',
      details: 'Development of 1,400+ acres dedicated to large-scale warehousing, food processing clusters, and modern automated component units.',
    },
    {
      phase: 'Modernization & Digital Green Park',
      year: '2024–Present (Current Phase)',
      details: 'Integration of 66kV dedicated sub-station, CETP connectivity, fiber optic backbone, and rooftop solar adoption across member plants.',
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Banner */}
      <section className="bg-navy-900 text-white py-16 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Karnataka Industrial Corridor
            </span>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight mb-4">
              Harohalli Industrial Area
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed">
              A premier industrial manufacturing hub situated along NH-948 in Ramanagara District,
              developed by the Karnataka Industrial Areas Development Board (KIADB) and nurtured by HIA.
            </p>
          </div>
        </div>
      </section>

      {/* Notice Disclaimer */}
      <div className="bg-amber-50 border-b border-amber-200 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-3 text-xs text-amber-800">
          <Info className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            <strong>Note on Industrial Statistics:</strong> Historical dates, unit counts, and technical capacities shown on this page are clearly labelled demonstration placeholders pending final verification from KIADB and the HIA Secretariat.
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
        {/* 1. OVERVIEW & TIMELINE */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-black text-navy-900 mb-4">Industrial Area Overview</h2>
            <div className="space-y-4 text-slate-700 text-sm leading-relaxed">
              <p>
                Harohalli Industrial Area is one of Karnataka's most strategic industrial estates, located approximately 45 kilometers
                south of Bengaluru central business district. Spread across 3,200+ acres spanning Phases 1, 2, and 3, the estate provides
                high-capacity connectivity to Bengaluru, Mysore, and Tamil Nadu via the Kanakapura highway corridor.
              </p>
              <p>
                Originally conceived by KIADB to decongest Bengaluru’s core industrial belts, Harohalli has evolved into a self-sustaining
                ecosystem encompassing precision engineering, automotive Tier-1 supplier clusters, agro-industries, and modern logistics parks.
              </p>
              <div className="p-4 rounded-xl bg-lightBlue-50 border border-lightBlue-200 mt-4">
                <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider mb-2">Location Advantages</h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                  <li>• 45 km to Bengaluru City Centre</li>
                  <li>• Direct access to National Highway 948</li>
                  <li>• Proximity to NICE Peripheral Ring Road</li>
                  <li>• Easy transit to Bidadi & Hosur industrial belts</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
            <h2 className="text-xl font-black text-navy-900 mb-4">Growth & Development Timeline</h2>
            <div className="space-y-5">
              {timeline.map((item, idx) => (
                <div key={idx} className="relative pl-6 border-l-2 border-royal-200">
                  <span className="absolute -left-1.5 top-0.5 w-3 h-3 rounded-full bg-royal-700 border-2 border-white"></span>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="text-navy-900">{item.phase}</span>
                    <span className="text-royal-700 bg-royal-50 px-1.5 py-0.5 rounded">{item.year}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-normal">{item.details}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. INDUSTRIAL SECTORS */}
        <section>
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-royal-800">Manufacturing Profile</span>
            <h2 className="text-3xl font-black text-navy-900">Key Industrial Sectors</h2>
            <p className="text-sm text-slate-600 mt-1">
              Diverse industrial verticals operating with advanced machinery and global quality certifications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sectors.map((sector, idx) => {
              const IconComp = sector.icon;
              return (
                <div
                  key={idx}
                  className={`bg-white rounded-xl border border-slate-200 border-l-4 ${sector.color} p-6 shadow-sm card-hover-effect flex flex-col justify-between`}
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-navy-900 mb-4">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-navy-900 text-lg mb-2 leading-tight">
                      {sector.name}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {sector.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 text-xs">
                    <div className="flex justify-between items-center text-slate-500 mb-1">
                      <span>Scale:</span>
                      <span className="font-semibold text-navy-900">{sector.unitsCount}</span>
                    </div>
                    <div className="text-slate-500">
                      <span className="font-medium text-slate-700">Key outputs:</span> {sector.keyProducts}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. INFRASTRUCTURE & COMMON FACILITIES */}
        <section className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-royal-800">Support Facilities</span>
            <h2 className="text-3xl font-black text-navy-900">Industrial Infrastructure</h2>
            <p className="text-sm text-slate-600 mt-1">
              State-of-the-art basic utilities, safety services, and industrial support systems in KIADB Harohalli.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-navy-900 text-lime flex items-center justify-center mb-3">
                <Truck className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-navy-900 mb-1">Roads & Freight Connectivity</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                4-lane concrete Main Spine Road and wide 24-meter internal industrial avenues engineered for heavy multi-axle freight trailers and container trucks.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-royal-700 text-white flex items-center justify-center mb-3">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-navy-900 mb-1">Electricity & Power Substation</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dedicated 66/11kV industrial power substation supplying dual-source reliability, automated SCADA fault isolation, and open access green power feeder.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-royal-900 text-lime flex items-center justify-center mb-3">
                <Droplets className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-navy-900 mb-1">Water Supply & Drainage</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                KIADB piped industrial water supply network, rainwater harvesting lakes, underground storm drains, and zero-overflow retention basins.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-lime-dark text-white flex items-center justify-center mb-3">
                <Recycle className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-navy-900 mb-1">Waste Management & CETP</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tie-ups with authorized Common Effluent Treatment Plants (CETP), KSPCB certified hazardous waste containment, and authorized scrap processing yards.
              </p>
            </div>
          </div>
        </section>

        {/* 4. INDUSTRIAL AREA MAP & PHOTO GALLERY */}
        <section className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-royal-800">Visual Location Guide</span>
              <h2 className="text-3xl font-black text-navy-900">Industrial Map & Layout</h2>
            </div>
            <a
              href="https://maps.google.com/?q=KIADB+Harohalli+Industrial+Area+Ramanagara"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 md:mt-0 inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:underline"
            >
              Open in Google Maps Satellite <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Interactive Google Map Embed */}
          <div className="w-full h-96 rounded-xl overflow-hidden border border-slate-300 shadow-inner mb-8 bg-slate-100">
            <iframe
              title="Harohalli Industrial Area Map"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              src="https://maps.google.com/maps?q=KIADB+Industrial+Area+Harohalli+Karnataka&t=&z=13&ie=UTF8&iwloc=&output=embed"
            ></iframe>
          </div>

          {/* Gallery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="rounded-lg overflow-hidden h-48 bg-slate-100 border border-slate-200">
              <img
                src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&auto=format&fit=crop&q=80"
                alt="Automated Production Floor"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-lg overflow-hidden h-48 bg-slate-100 border border-slate-200">
              <img
                src="https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=600&auto=format&fit=crop&q=80"
                alt="Machinery Welding Shop"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-lg overflow-hidden h-48 bg-slate-100 border border-slate-200">
              <img
                src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&auto=format&fit=crop&q=80"
                alt="Container Freight Depot"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
