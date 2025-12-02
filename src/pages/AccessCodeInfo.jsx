import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';
import { ArrowLeft, CreditCard, MessageCircle, QrCode } from 'lucide-react';

const AccessCodeInfo = () => {
    const [vipPrice, setVipPrice] = useState('Loading...');
    const navigate = useNavigate();

    useEffect(() => {
        const fetchPrice = async () => {
            const { data, error } = await supabase
                .from('app_settings')
                .select('value')
                .eq('key', 'vip_price')
                .single();

            if (data) {
                setVipPrice(data.value);
            } else {
                setVipPrice('Rp 100.000'); // Default fallback
            }
        };
        fetchPrice();
    }, []);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 transition-colors duration-300">
            <div className="max-w-md mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300">
                        <ArrowLeft size={24} />
                    </button>
                    <ThemeToggle />
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl overflow-hidden">
                    <div className="bg-indigo-600 p-8 text-center">
                        <h1 className="text-3xl font-bold text-white mb-2">VIP Access</h1>
                        <p className="text-indigo-100">Unlock premium features</p>
                    </div>

                    <div className="p-8 space-y-8">
                        <div className="text-center">
                            <p className="text-gray-500 dark:text-gray-400 mb-2">Current Price</p>
                            <p className="text-4xl font-bold text-gray-900 dark:text-white">{vipPrice}</p>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full text-blue-600 dark:text-blue-400">
                                    <CreditCard size={24} />
                                </div>
                                <div>
                                    <p className="font-medium text-gray-900 dark:text-white">Bank Transfer</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">BCA: 1234567890 (A.N Admin)</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full text-green-600 dark:text-green-400">
                                    <MessageCircle size={24} />
                                </div>
                                <div>
                                    <p className="font-medium text-gray-900 dark:text-white">WhatsApp Confirmation</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Send proof of payment</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-center">
                            {/* Placeholder QR Code */}
                            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                                <QrCode size={150} className="text-gray-900" />
                                <p className="text-center text-xs mt-2 text-gray-500">Scan to Pay</p>
                            </div>
                        </div>

                        <a
                            href="https://wa.me/6285868733378?text=I%20want%20to%20buy%20VIP%20Access"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-full"
                        >
                            <Button className="w-full bg-green-600 hover:bg-green-700 shadow-green-500/30">
                                Contact via WhatsApp
                            </Button>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AccessCodeInfo;
