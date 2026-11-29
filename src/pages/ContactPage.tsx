import React, {useState} from 'react';
import {MapPin, Phone, Mail, Clock, Send, CheckCircle2} from 'lucide-react';
import {BG_CONTACT_LIAISON} from '../data/kwaraConfig';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

export const ContactPage: React.FC<{
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}> = ({onToast}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [lga, setLga] = useState('Ilorin West');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || phone.trim().length < 8 || message.trim().length < 10) {
      onToast('error', 'Please provide your name, phone number, and message.');
      return;
    }
    setSubmitted(true);
    onToast('success', 'Liaison inquiry logged with the SGM-Hub Support Desk.');
  };

  return (
    <div className="space-y-10 pb-14">
      <PageHeaderBanner
        imageUrl={BG_CONTACT_LIAISON}
        imageAlt="SGM-Hub Kwara State liaison desk and secretariat support office"
        kicker="SGM-Hub Kwara State Liaison Channels"
        title="Contact & Support Desk"
        description="Reach the Office of the Special Adviser on Support Group Mobilization for chapter accreditation, Group Leader approval, VIN transfer requests, or Digital ID support."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            {[
              {
                title: 'Secretariat Office',
                detail:
                  'Office of the Special Adviser on Support Group Mobilization, Government House Complex, Ahmadu Bello Way, Ilorin, Kwara State.',
                icon: MapPin,
              },
              {
                title: 'Mobilization Support Line',
                detail: '+234 (0) 803 000 4500 · Zonal Liaison Desk',
                icon: Phone,
              },
              {
                title: 'Official Email',
                detail: 'supportgroups@kwarastate.gov.ng',
                icon: Mail,
              },
              {
                title: 'Office Hours',
                detail: 'Monday – Friday · 8:00 AM – 4:00 PM WAT',
                icon: Clock,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start gap-3.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#FFF7ED] dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#F97316] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                      {item.title}
                    </h2>
                    <p className="text-sm text-[#475569] dark:text-slate-300 mt-0.5">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7">
            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
                <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-white">
                  Inquiry Received
                </h2>
                <p className="text-sm text-[#475569] dark:text-slate-300 max-w-md mx-auto">
                  Thank you, {name}. Our SGM-Hub LGA liaison desk for {lga} will follow up via{' '}
                  {phone}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setMessage('');
                  }}
                  className="min-h-[42px] px-5 rounded-xl bg-[#F97316] text-white text-sm font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                  Submit a Liaison Request
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3.5 text-sm focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0803 000 0000"
                      className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3.5 text-sm focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Local Government Area
                  </label>
                  <input
                    type="text"
                    value={lga}
                    onChange={(e) => setLga(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3.5 text-sm focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Message or Accreditation Request
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your inquiry, chapter accreditation, or group transfer request..."
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white p-3.5 text-sm focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold px-6 py-2.5 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
