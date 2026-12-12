import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Mail, Phone, Clock, ShieldCheck, FileCheck, Send } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const GrievanceRedressal = () => {
    const { t } = useLanguage();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        category: 'privacy',
        complaintDetails: ''
    });
    const [submitting, setSubmitting] = useState(false);
    const [ticketId, setTicketId] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            const res = await api.post('/legal/grievance', formData);
            if (res.data.success) {
                setTicketId(res.data.ticketId);
                toast.success(t.grievance?.ticketSuccess || 'Grievance ticket submitted successfully!');
            }
        } catch (err) {
            console.error(err);
            toast.error('Failed to submit grievance complaint');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="bg-surface-1 min-h-screen pb-20">
            <div className="bg-white text-text-primary border-b border-border pt-10 pb-8 md:pt-14 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-3xl mx-auto space-y-3">
                    <h1 className="text-[1.75rem] md:text-4xl font-bold leading-tight">{t.grievance?.title || 'Grievance Redressal Officer'}</h1>
                    <p className="text-purple-200 text-sm font-medium">{t.grievance?.subtitle || 'DPDP Act 2023 & Information Technology Act 2000 Grievance Desk'}</p>
                </div>
            </div>

            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Officer Information Card */}
                <div className="p-8 bg-white rounded-xl border border-gray-100 space-y-6 lg:col-span-1 h-fit">
                    <h2 className="text-xl font-bold text-gray-900">{t.grievance?.officerTitle || 'Designated Grievance Officer'}</h2>
                    
                    <div className="space-y-4 text-xs font-medium text-gray-600">
                        <div>
                            <span className="font-semibold text-gray-900 block text-sm">{t.grievance?.officerName || 'Grievance Redressal Desk'}</span>
                            <p className="text-gray-400">{t.grievance?.officerRole || 'MatsyaLink Data Protection Officer'}</p>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <Mail className="text-purple-600 flex-shrink-0" size={18} />
                            <div>
                                <span className="font-bold text-gray-900 block">{t.grievance?.emailLabel || 'Email Address'}</span>
                                <a href={`mailto:${t.grievance?.email || 'grievance@matsyalink.com'}`} className="text-blue-600 underline">{t.grievance?.email || 'grievance@matsyalink.com'}</a>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <Phone className="text-purple-600 flex-shrink-0" size={18} />
                            <div>
                                <span className="font-bold text-gray-900 block">{t.grievance?.phoneLabel || 'Helpline Number'}</span>
                                <span>{t.grievance?.phone || '+91 7432879256 (Mon - Sat, 10 AM - 6 PM IST)'}</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <Clock className="text-purple-600 flex-shrink-0" size={18} />
                            <div>
                                <span className="font-bold text-gray-900 block">{t.grievance?.responseTimelinesLabel || 'Response Timelines (SLA)'}</span>
                                <span>{t.grievance?.responseTimelines || 'Acknowledgment: Within 24 hours\nResolution: Within 72 business hours'}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Complaint Submission Form */}
                <div className="p-8 bg-white rounded-xl border border-gray-100 lg:col-span-2">
                    {ticketId ? (
                        <div className="text-center py-12 space-y-4">
                            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
                                <FileCheck size={32} />
                            </div>
                            <h3 className="font-bold text-gray-900 text-2xl">{t.grievance?.registeredTitle || 'Grievance Ticket Registered'}</h3>
                            <p className="text-sm text-gray-500 max-w-md mx-auto">
                                {t.grievance?.registeredDesc || 'Your reference ID is '}<strong className="text-gray-900 font-semibold">{ticketId}</strong>{t.grievance?.registeredSuffix || '. Our Grievance Officer will review your complaint and respond within 72 hours.'}
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <h2 className="text-xl font-bold text-gray-900">{t.grievance?.formTitle || 'File a Formal Grievance Complaint'}</h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">{t.grievance?.nameLabel || 'Your Full Name *'}</label>
                                    <input 
                                        type="text" 
                                        required 
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-purple-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">{t.grievance?.emailLabel || 'Email Address *'}</label>
                                    <input 
                                        type="email" 
                                        required 
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-purple-600"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">{t.grievance?.phoneLabel || 'Phone Number'}</label>
                                    <input 
                                        type="tel" 
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-purple-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">{t.grievance?.categoryLabel || 'Complaint Category *'}</label>
                                    <select 
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-purple-600 bg-white font-bold"
                                    >
                                        <option value="privacy">{t.grievance?.categories?.privacy || 'Personal Data / Privacy Violation'}</option>
                                        <option value="consent">{t.grievance?.categories?.consent || 'Consent Withdrawal Issue'}</option>
                                        <option value="fraud">{t.grievance?.categories?.fraud || 'Listing Fraud / Fraudulent Seller'}</option>
                                        <option value="account">{t.grievance?.categories?.account || 'Account Deletion Request Issue'}</option>
                                        <option value="other">{t.grievance?.categories?.other || 'Other Regulatory Violation'}</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">{t.grievance?.detailsLabel || 'Complaint Details *'}</label>
                                <textarea 
                                    rows={5}
                                    required
                                    value={formData.complaintDetails}
                                    onChange={(e) => setFormData({ ...formData, complaintDetails: e.target.value })}
                                    placeholder={t.grievance?.detailsPlaceholder || 'Provide detailed information regarding your complaint...'}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-purple-600"
                                />
                            </div>

                            <button 
                                type="submit"
                                disabled={submitting}
                                className="w-full py-4 bg-primary hover:bg-primary-dark text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
                            >
                                <Send size={16} />
                                {submitting ? (t.grievance?.submittingText || 'Submitting Ticket...') : (t.grievance?.submitButton || 'Submit Grievance Complaint')}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default GrievanceRedressal;
