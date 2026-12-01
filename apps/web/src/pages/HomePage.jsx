import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { HospitalAutocomplete } from '../components/common/HospitalAutocomplete';
import { CaregiverCard } from '../components/common/CaregiverCard';
import { InquiryModal } from '../components/common/InquiryModal';
import {
    ArrowRight,
    Building2,
    CheckCircle2,
    Coins,
    MessageCircle,
    PhoneCall,
    ShieldCheck
} from 'lucide-react';
import heroCareImage from '../assets/images/elderly_care_warm_1791087234928.jpg';

export const HomePage = () => {
    const { caregivers } = useData();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [selectedHospital, setSelectedHospital] = useState('');
    const [selectedService, setSelectedService] = useState('whole_day');
    const [maxBudget, setMaxBudget] = useState(6000);
    const [modalOpen, setModalOpen] = useState(false);
    const [targetContact, setTargetContact] = useState(null);

    const handleSearch = (event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        if (selectedHospital) params.set('hospital', selectedHospital);
        if (selectedService) params.set('availability', selectedService);
        if (maxBudget) params.set('max_price', maxBudget.toString());
        navigate(`/caregivers?${params.toString()}`);
    };

    const handleQuickContact = (caregiver) => {
        setTargetContact(caregiver);
        setModalOpen(true);
    };

    const trustPoints = [
        t('policeIdVerified'),
        t('directWhatsAppContact'),
        t('transparentLkrRates')
    ];

    const benefits = [
        { icon: ShieldCheck, title: t('card1Title'), description: t('card1Desc') },
        { icon: Coins, title: t('card2Title'), description: t('card2Desc') },
        { icon: MessageCircle, title: t('card3Title'), description: t('card3Desc') }
    ];

    const searchPanel = (
        <section id="find-care" className="scroll-mt-24 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl rounded-3xl border border-[#b1f2ff] bg-white p-5 shadow-md sm:p-8">
                <div className="mb-6">
                    <h2 className="text-2xl font-bold tracking-tight text-[#172B25] sm:text-3xl">
                        {t('quickHospitalSearch')}
                    </h2>
                    <p className="mt-2 text-base text-[#526059]">
                        {t('govPrivateHospitals')}
                    </p>
                </div>
                <form onSubmit={handleSearch} className="grid gap-5 md:grid-cols-2 xl:grid-cols-12 xl:items-end">
                    <div className="xl:col-span-5">
                        <label className="mb-2 block text-sm font-semibold text-[#172B25]">
                            {t('selectHospitalOrDistrict')}
                        </label>
                        <HospitalAutocomplete
                            value={selectedHospital}
                            onChange={setSelectedHospital}
                            placeholder={t('hospitalSearchPlaceholder')}
                        />
                    </div>
                    <div className="xl:col-span-3">
                        <label htmlFor="care-shift" className="mb-2 block text-sm font-semibold text-[#172B25]">
                            {t('shiftCoverage')}
                        </label>
                        <select
                            id="care-shift"
                            value={selectedService}
                            onChange={(event) => setSelectedService(event.target.value)}
                            className="min-h-12 w-full rounded-xl border border-[#b1f2ff] bg-white px-3.5 text-base text-[#172B25] outline-none transition focus:border-[#3dcfff] focus:ring-2 focus:ring-[#3dcfff]/20"
                        >
                            <option value="whole_day">{t('whole_day')}</option>
                            <option value="nights">{t('nights')}</option>
                            <option value="half_day_morning">{t('half_day_morning')}</option>
                            <option value="half_day_afternoon">{t('half_day_afternoon')}</option>
                        </select>
                    </div>
                    <div className="xl:col-span-2">
                        <div className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold text-[#172B25]">
                            <label htmlFor="max-budget">{t('maxBudget')}</label>
                            <span className="tabular-nums text-[#0a7a9e]">Rs. {maxBudget.toLocaleString()}</span>
                        </div>
                        <input
                            id="max-budget"
                            type="range"
                            min={3000}
                            max={8000}
                            step={500}
                            value={maxBudget}
                            onChange={(event) => setMaxBudget(Number(event.target.value))}
                            className="mt-3 h-2 w-full cursor-pointer accent-[#3dcfff]"
                        />
                    </div>
                    <div className="xl:col-span-2">
                        <button
                            type="submit"
                            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3dcfff] px-4 text-base font-semibold text-[#062B38] transition-colors hover:bg-[#1eb5df]"
                        >
                            {t('searchBtn')}
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </div>
                </form>
            </div>
        </section>
    );

    return (
        <div className="space-y-12 pb-16 sm:space-y-16">
            <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#b1f2ff] bg-white px-4 py-3 text-sm">
                    <div className="flex items-center gap-2 text-[#172B25]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#63e5ff]" />
                        <span className="font-semibold">{t('emergencyNotice')}</span>
                        <span className="hidden text-[#526059] md:inline">
                            · National Hospital NHSL, Kalubowila, Ragama &amp; Kandy
                        </span>
                    </div>
                    <a
                        href="tel:1990"
                        className="inline-flex items-center gap-2 font-semibold text-[#0a7a9e] hover:underline"
                    >
                        <PhoneCall className="h-4 w-4" />
                        {t('call247')}
                    </a>
                </div>
            </div>

            {searchPanel}

            <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 md:grid-cols-2 md:gap-10 lg:gap-14 lg:px-8">
                <div className="space-y-6">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#d8f9ff] px-3.5 py-2 text-sm font-semibold text-[#0a7a9e]">
                        <ShieldCheck className="h-4 w-4" />
                        {t('policeIdVerified')}
                    </span>
                    <div className="space-y-4">
                        <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-[#172B25] sm:text-5xl lg:text-[3.5rem]">
                            {t('heroTitle1')}{' '}
                            <span className="text-[#0a7a9e]">{t('heroTitleHighlight')}</span>
                        </h1>
                        <p className="max-w-xl text-base leading-7 text-[#526059] sm:text-lg">
                            {t('heroSubtitle')}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <a
                            href="#find-care"
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#3dcfff] px-6 py-3 text-base font-semibold text-[#062B38] shadow-sm transition-colors hover:bg-[#1eb5df]"
                        >
                            {t('scheduleConsultation')}
                            <ArrowRight className="h-4 w-4" />
                        </a>
                        <Link
                            to="/how-it-works"
                            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#b1f2ff] bg-white px-6 py-3 text-base font-semibold text-[#172B25] transition-colors hover:bg-[#d8f9ff]"
                        >
                            {t('howItWorks')}
                        </Link>
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[#b1f2ff] pt-5 text-sm text-[#526059]">
                        {trustPoints.map((point) => (
                            <span key={point} className="inline-flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#63e5ff]" />
                                {point}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="relative hidden md:block">
                    <img
                        src={heroCareImage}
                        alt="Caregiver supporting an older person"
                        className="h-[300px] w-full rounded-3xl object-cover shadow-lg sm:h-[390px] lg:h-[440px]"
                    />
                    <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-lg backdrop-blur sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-xs sm:p-5">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#d8f9ff] text-[#0a7a9e]">
                                <Building2 className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="font-semibold text-[#172B25]">{t('quickHospitalSearch')}</p>
                                <p className="mt-0.5 text-sm text-[#526059]">{t('govPrivateHospitals')}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-8 max-w-2xl">
                    <p className="text-sm font-semibold uppercase tracking-wide text-[#0a7a9e]">
                        {t('dedicatedToFamilies')}
                    </p>
                    <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#172B25] sm:text-4xl">
                        {t('storyTitle')}
                    </h2>
                    <p className="mt-3 text-base leading-7 text-[#526059]">
                        {t('storyText')}
                    </p>
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                    {benefits.map(({ icon: Icon, title, description }) => (
                        <article key={title} className="rounded-2xl border border-[#b1f2ff] bg-white p-6 shadow-sm">
                            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#d8f9ff] text-[#0a7a9e]">
                                <Icon className="h-6 w-6" />
                            </div>
                            <h3 className="text-lg font-semibold text-[#172B25]">{title}</h3>
                            <p className="mt-2 text-sm leading-6 text-[#526059]">{description}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wide text-[#0a7a9e]">
                            {t('findCaregivers')}
                        </p>
                        <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#172B25]">
                            {t('topRatedCaregivers')}
                        </h2>
                        <p className="mt-2 text-base text-[#526059]">{t('topRatedSubtitle')}</p>
                    </div>
                    <Link
                        to="/caregivers"
                        className="inline-flex items-center gap-2 font-semibold text-[#0a7a9e] hover:text-[#1eb5df]"
                    >
                        {t('viewAllProviders')}
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
                {caregivers.length > 0 ? (
                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {caregivers.slice(0, 3).map((caregiver) => (
                            <CaregiverCard
                                key={caregiver.id}
                                caregiver={caregiver}
                                onQuickContact={handleQuickContact}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-[#b1f2ff] bg-white p-8 text-center">
                        <p className="text-lg font-semibold text-[#172B25]">{t('noCaregiversFound')}</p>
                        <Link to="/caregivers" className="mt-4 inline-flex font-semibold text-[#0a7a9e] hover:underline">
                            {t('viewAllProviders')}
                        </Link>
                    </div>
                )}
            </section>

            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col gap-6 rounded-3xl bg-[#d8f9ff] p-7 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-2xl">
                        <p className="text-sm font-semibold uppercase tracking-wide text-[#0a7a9e]">
                            {t('forAgencies')}
                        </p>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#172B25] sm:text-3xl">
                            {t('agencyBannerTitle')}
                        </h2>
                        <p className="mt-3 text-base leading-7 text-[#526059]">
                            {t('agencyBannerSubtitle')}
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-3">
                        <Link
                            to="/register"
                            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#3dcfff] px-5 py-3 font-semibold text-[#062B38] hover:bg-[#1eb5df]"
                        >
                            {t('listYourAgency')}
                        </Link>
                        <Link
                            to="/agencies"
                            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#b1f2ff] bg-white px-5 py-3 font-semibold text-[#172B25] hover:bg-[#d8f9ff]"
                        >
                            {t('agenciesDirectory')}
                        </Link>
                    </div>
                </div>
            </section>

            {targetContact && (
                <InquiryModal
                    isOpen={modalOpen}
                    onClose={() => setModalOpen(false)}
                    target={targetContact}
                    targetType="caregiver"
                />
            )}
        </div>
    );
};
