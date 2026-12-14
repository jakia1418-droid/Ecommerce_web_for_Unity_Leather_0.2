import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Facebook,
  MapPin,
  Phone,
} from 'lucide-react';
import type { AppRoute, StoreSettings } from '../types';
import {
  FUTURE_CATEGORIES_ROADMAP,
  STORE_IMAGES,
} from '../data/catalog';
import { SafeImage } from '../components/SafeImage';
import { UnityLogo } from '../components/UnityLogo';

interface InfoPageProps {
  route: AppRoute;
  settings: StoreSettings;
  storeLocatorNode?: React.ReactNode;
  onNavigate: (route: AppRoute) => void;
}

export const InfoPages: React.FC<InfoPageProps> = ({
  route,
  settings,
  storeLocatorNode,
  onNavigate,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');


  if (route.name === 'about') {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="text-xs uppercase tracking-[0.18em] text-[#B58A4A] font-semibold">
              Our Heritage & House Model
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#24150F] leading-tight">
              Unity Leather — Barishal Flagship Footwear House
            </h1>
            <p className="text-sm sm:text-base text-[#382318] leading-relaxed">
              {settings.brandStorySummary}
            </p>
            <p className="text-sm text-[#382318]/85 leading-relaxed">
              Located at {settings.storeAddress}, Unity Leather welcomes customers to explore this public catalogue and contact the Barishal showroom to confirm current products, pricing, sizing, and availability.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'shop', category: 'all' })}
                className="px-6 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
              >
                Explore Footwear
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className="px-6 py-3 border border-[#24150F] text-[#24150F] text-xs font-semibold uppercase tracking-wider"
              >
                Visit Showroom
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 aspect-[16/10] bg-[#24150F] border border-[#E9DFD1] overflow-hidden">
            <SafeImage
              src={STORE_IMAGES.craftsmanship}
              alt="Unity Leather craftsmanship workbench"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Future Product Roadmap */}
        <section className="pt-10 border-t border-[#E9DFD1]">
          <div className="text-xs uppercase tracking-[0.18em] text-[#B58A4A] font-semibold">
            Upcoming Product Exploration
          </div>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#24150F]">
            Future Footwear Categories Under Evaluation
          </h2>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {FUTURE_CATEGORIES_ROADMAP.map((cat) => (
              <div key={cat.id} className="p-4 bg-white border border-[#E9DFD1] space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-[#B58A4A] font-medium">
                  {cat.evaluationStage}
                </div>
                <h3 className="font-display text-lg font-semibold text-[#24150F]">{cat.name}</h3>
                <p className="text-xs text-[#382318]/80 leading-relaxed">{cat.notes}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (route.name === 'contact') {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-[#24150F] text-[#F7F3EC] p-7 sm:p-9 space-y-6">
            <UnityLogo variant="crest" />
            <div>
              <h1 className="font-display text-3xl font-semibold text-white">
                Barishal Showroom & Customer Enquiries
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-[#E9DFD1]/80 leading-relaxed">
                Visit the showroom or contact our team to ask about the products shown in this catalogue. Please confirm material details, sizing, pricing, and availability directly.
              </p>
            </div>
            <div className="space-y-4 text-sm text-[#E9DFD1]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#B58A4A] mt-1 shrink-0" />
                <span>{settings.storeAddress}</span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <Phone className="w-4 h-4 text-[#B58A4A] shrink-0" />
                <a href={`tel:${settings.storePhone}`} className="hover:text-[#B58A4A]">
                  {settings.storePhone}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#B58A4A] shrink-0" />
                <span>{settings.storeHours}</span>
              </div>
              <div className="flex items-center gap-3">
                <Facebook className="w-4 h-4 text-[#B58A4A] shrink-0" />
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[#B58A4A]"
                >
                  facebook.com/unityleather3
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E9DFD1] p-7 sm:p-9">
            <h2 className="font-display text-2xl font-semibold text-[#24150F] mb-4">
              Send a Store Inquiry
            </h2>
            {contactSent ? (
              <div className="p-5 bg-[#F7F3EC] border border-[#B58A4A] text-sm text-[#24150F] flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#B58A4A]" />
                <span>
                  Your enquiry has been prepared in WhatsApp. Please review it and tap Send to deliver it to our showroom. If WhatsApp did not open, call {settings.storePhone}.
                </span>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const inquiry = [
                    'Unity Leather showroom enquiry',
                    'Name: ' + contactName,
                    'Phone: ' + contactPhone,
                    'Subject: ' + contactSubject,
                    'Message: ' + contactMessage,
                  ].join('\\n');
                  window.open(
                    'https://wa.me/8801721700847?text=' + encodeURIComponent(inquiry),
                    '_blank',
                    'noopener,noreferrer'
                  );
                  setContactSent(true);
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your Name"
                    className="bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Mobile Number (01XXXXXXXXX)"
                    className="bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  placeholder="Subject (Size inquiry, Bulk order, Exchange...)"
                  className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
                />
                <textarea
                  rows={4}
                  required
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="How can our Barishal showroom team help you?"
                  className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="px-7 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318]"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>

        {storeLocatorNode && <div className="mt-10">{storeLocatorNode}</div>}
      </div>
    );
  }

  if (route.name === 'track-order') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-5">
        <div className="text-xs uppercase tracking-[0.18em] text-[#B58A4A] font-medium">Customer Care</div>
        <h1 className="font-display text-4xl font-semibold text-[#24150F]">Order Tracking</h1>
        <p className="text-sm text-[#382318]/80 leading-relaxed">
          Online order tracking is not available during the public catalogue launch. If you have an existing showroom order, please contact our team directly with your receipt or order reference.
        </p>
        <a href="tel:01721700847" className="inline-flex px-6 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider">Call 01721700847</a>
      </div>
    );
  }
  if (route.name === 'faq') {
    const faqs = [
      {
        q: 'Can I order directly from this website?',
        a: 'Not yet. This public catalogue is a showcase only. Online checkout, payment, and order submission are currently disabled. Please contact the showroom directly to discuss a purchase.',
      },
      {
        q: 'Are the displayed prices and sizes confirmed?',
        a: 'No. Product entries and prices are sample catalogue references. Please call or message the showroom to confirm current products, exact prices, available EU sizes, and stock.',
      },
      {
        q: 'How do I confirm my EU shoe size?',
        a: `Contact our showroom team at ${settings.storePhone} for sizing guidance before visiting or purchasing.`,
      },
      {
        q: 'Where is the Unity Leather showroom?',
        a: `Visit us at ${settings.storeAddress} during ${settings.storeHours}.`,
      },
    ];
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <h1 className="font-display text-4xl font-semibold text-[#24150F]">
          Frequently Asked Questions
        </h1>
        <div className="divide-y divide-[#E9DFD1] border border-[#E9DFD1] bg-white">
          {faqs.map((item, idx) => (
            <div key={item.q} className="p-5">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left font-semibold text-sm text-[#24150F]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="mt-3 text-xs sm:text-sm text-[#382318]/85 leading-relaxed">
                  {item.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (route.name === 'design-system') {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-[#B58A4A] font-semibold">
            Unity Leather 2.0
          </div>
          <h1 className="font-display text-4xl font-semibold text-[#24150F] mt-1">
            Brand & Visual Identity Guidelines
          </h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-[#24150F] p-8 flex flex-col items-center justify-center gap-4 border border-[#382318]">
            <UnityLogo variant="crest" />
            <p className="text-xs text-[#E9DFD1]/80 text-center">
              Preserved Gold Shield Emblem on Deep Espresso (#24150F)
            </p>
          </div>
          <div className="bg-white border border-[#E9DFD1] p-8 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#24150F]">Color Tokens</h2>
            <div className="grid grid-cols-3 gap-3 text-xs">
              {[
                { name: 'Espresso', hex: '#24150F' },
                { name: 'Chocolate', hex: '#382318' },
                { name: 'Antique Gold', hex: '#B58A4A' },
                { name: 'Warm Ivory', hex: '#F7F3EC' },
                { name: 'Soft Beige', hex: '#E9DFD1' },
                { name: 'Charcoal', hex: '#252321' },
              ].map((sw) => (
                <div key={sw.name} className="border border-[#E9DFD1] p-2">
                  <div className="h-10 w-full" style={{ backgroundColor: sw.hex }} />
                  <div className="mt-1.5 font-semibold text-[#24150F]">{sw.name}</div>
                  <div className="font-mono text-[10px] text-[#382318]/75">{sw.hex}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Policy pages: delivery-policy, return-policy, privacy-policy, terms
  // The public catalogue does not currently provide online ordering, delivery booking, or payment.
  const policyMeta: Record<string, { title: string; body: string[] }> = {
    'delivery-policy': {
      title: 'Delivery Information',
      body: [
        'This website is a public product catalogue only. It does not accept orders or arrange delivery.',
        'Delivery availability, courier options, fees, coverage areas, and estimated timelines have not been confirmed on this website.',
        'Please contact the showroom directly to discuss any delivery arrangements before making a purchase. Do not treat sample fees or delivery examples elsewhere as a confirmed offer.',
      ],
    },
    'return-policy': {
      title: 'Exchange & Return Information',
      body: [
        'This public catalogue does not process purchases, returns, or exchanges.',
        'Exchange and return eligibility, time limits, product condition requirements, and any applicable charges must be confirmed directly with the showroom before purchase.',
        `For questions about an existing showroom purchase, contact ${settings.storePhone} and keep your receipt or order reference available.`,
      ],
    },
    'privacy-policy': {
      title: 'Privacy Notice',
      body: [
        'This website is a public catalogue. Online checkout, payment, and order submission are disabled.',
        'If you use account or profile features, information you submit may be processed by the application services configured for those features. If you contact the showroom by phone, Facebook, or WhatsApp, the information you choose to share is handled through the service you use.',
        'Do not send passwords, payment card details, banking credentials, or one-time verification codes through catalogue forms or social messaging. Contact the showroom if you have questions about information you have shared.',
      ],
    },
    terms: {
      title: 'Catalogue Terms',
      body: [
        'Product entries, images, descriptions, prices, sizes, materials, and availability shown in this catalogue are illustrative references and may not reflect current showroom stock or final specifications.',
        'Contact the showroom to verify all product details and any purchase conditions before making a decision. Display on this website does not confirm stock, reserve an item, or create an order.',
        'Online checkout, payment, and order submission are not available through this website. Any purchase, delivery, exchange, or return arrangements must be discussed directly with the showroom.',
      ],
    },
  };

  const policy = policyMeta[route.name] || policyMeta['terms'];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
      <h1 className="font-display text-4xl font-semibold text-[#24150F]">{policy.title}</h1>
      <div className="bg-white border border-[#E9DFD1] p-7 space-y-4">
        {policy.body.map((para) => (
          <p key={para} className="text-sm text-[#382318] leading-relaxed">
            {para}
          </p>
        ))}
      </div>
    </div>
  );
};
