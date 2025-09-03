// Live Crypto Price Integration and Deposit Management

class CryptoManager {
    constructor() {
        this.cryptoData = [];
        this.depositAddresses = {};
        this.currentAddressIndex = {};
        this.priceUpdateInterval = null;
    }

    // Initialize crypto data with live prices
    async initializeCrypto() {
        try {
            // Load live prices and addresses
            await Promise.all([
                this.loadLivePrices(),
                this.loadDepositAddresses()
            ]);
            
            // Start price updates every 30 seconds
            this.startPriceUpdates();
            
            // Initialize deposit functionality
            this.initializeDepositModals();
            
        } catch (error) {
            console.error('Error initializing crypto:', error);
            this.loadFallbackData();
        }
    }

    // Load live crypto prices from backend
    async loadLivePrices() {
        try {
            const response = await fetch('/api/crypto/prices');
            const prices = await response.json();
            
            this.cryptoData = [
                {
                    id: 'bitcoin',
                    asset: 'Bitcoin',
                    ticker: 'BTC',
                    price: prices.bitcoin?.usd || 42500,
                    change: prices.bitcoin?.usd_24h_change || 2.5,
                    marketCap: prices.bitcoin?.usd_market_cap || 835000000000
                },
                {
                    id: 'ethereum',
                    asset: 'Ethereum',
                    ticker: 'ETH',
                    price: prices.ethereum?.usd || 2800,
                    change: prices.ethereum?.usd_24h_change || -1.2,
                    marketCap: prices.ethereum?.usd_market_cap || 336000000000
                },
                {
                    id: 'tether',
                    asset: 'Tether',
                    ticker: 'USDT',
                    price: prices.tether?.usd || 1.00,
                    change: prices.tether?.usd_24h_change || 0.01,
                    marketCap: prices.tether?.usd_market_cap || 96000000000
                },
                {
                    id: 'usd-coin',
                    asset: 'USD Coin',
                    ticker: 'USDC',
                    price: prices['usd-coin']?.usd || 1.00,
                    change: prices['usd-coin']?.usd_24h_change || -0.01,
                    marketCap: prices['usd-coin']?.usd_market_cap || 33000000000
                }
            ];
            
            this.updatePriceDisplay();
            console.log('Live crypto prices loaded successfully');
            
        } catch (error) {
            console.error('Error loading live prices:', error);
            throw error;
        }
    }

    // Load deposit addresses from backend
    async loadDepositAddresses() {
        try {
            const response = await fetch('/api/crypto/addresses');
            this.depositAddresses = await response.json();
            
            // Initialize address indices
            Object.keys(this.depositAddresses).forEach(crypto => {
                this.currentAddressIndex[crypto] = 0;
            });
            
            console.log('Deposit addresses loaded successfully');
            
        } catch (error) {
            console.error('Error loading deposit addresses:', error);
            // Use fallback addresses
            this.depositAddresses = {
                'bitcoin': ['bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh'],
                'ethereum': ['0x742f35Cc6bf2f5e8F6F1e8e0F5B2F3d3f5e6F7A8'],
                'tether': ['0x742f35Cc6bf2f5e8F6F1e8e0F5B2F3d3f5e6F7A8'],
                'usd-coin': ['0x742f35Cc6bf2f5e8F6F1e8e0F5B2F3d3f5e6F7A8']
            };
        }
    }

    // Start automatic price updates
    startPriceUpdates() {
        this.priceUpdateInterval = setInterval(async () => {
            try {
                await this.loadLivePrices();
            } catch (error) {
                console.error('Error updating prices:', error);
            }
        }, 30000); // Update every 30 seconds
    }

    // Update price display in the UI
    updatePriceDisplay() {
        this.cryptoData.forEach(crypto => {
            // Update crypto assets table
            const priceElement = document.querySelector(`[data-crypto-price="${crypto.id}"]`);
            const changeElement = document.querySelector(`[data-crypto-change="${crypto.id}"]`);
            
            if (priceElement) {
                priceElement.textContent = `$${crypto.price.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: crypto.price < 1 ? 4 : 2
                })}`;
            }
            
            if (changeElement) {
                const changeClass = crypto.change >= 0 ? 'text-green-400' : 'text-red-400';
                const changeSymbol = crypto.change >= 0 ? '+' : '';
                changeElement.textContent = `${changeSymbol}${crypto.change.toFixed(2)}%`;
                changeElement.className = `text-sm ${changeClass}`;
            }
        });
        
        // Update wallet balances with current prices
        this.updateWalletValues();
    }

    // Update wallet values based on current prices
    updateWalletValues() {
        let totalValue = 0;
        
        this.cryptoData.forEach(crypto => {
            const balanceElement = document.querySelector(`[data-balance="${crypto.ticker.toLowerCase()}"]`);
            const valueElement = document.querySelector(`[data-value="${crypto.ticker.toLowerCase()}"]`);
            
            if (balanceElement && valueElement) {
                const balance = parseFloat(balanceElement.textContent) || 0;
                const value = balance * crypto.price;
                totalValue += value;
                
                valueElement.textContent = `$${value.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })}`;
            }
        });
        
        // Update total portfolio value
        const totalElement = document.querySelector('[data-total-value]');
        if (totalElement) {
            totalElement.textContent = `$${totalValue.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}`;
        }
    }

    // Initialize deposit modal functionality
    initializeDepositModals() {
        // Handle both dashboard deposit button and crypto table deposit buttons
        this.setupDepositButtons();
        this.setupDepositModal();
    }

    // Setup deposit buttons
    setupDepositButtons() {
        // Dashboard deposit button
        const dashboardDepositBtn = document.querySelector('#deposit-btn, .deposit-button');
        if (dashboardDepositBtn) {
            dashboardDepositBtn.addEventListener('click', () => {
                this.openDepositModal('bitcoin'); // Default to Bitcoin
            });
        }

        // Crypto table deposit buttons
        document.addEventListener('click', (e) => {
            if (e.target.matches('.crypto-deposit-btn') || e.target.closest('.crypto-deposit-btn')) {
                e.preventDefault();
                const button = e.target.matches('.crypto-deposit-btn') ? e.target : e.target.closest('.crypto-deposit-btn');
                const cryptoId = button.dataset.crypto || 'bitcoin';
                this.openDepositModal(cryptoId);
            }
        });
    }

    // Setup deposit modal
    setupDepositModal() {
        // Create deposit modal if it doesn't exist
        let modal = document.getElementById('deposit-modal');
        if (!modal) {
            modal = this.createDepositModal();
            document.body.appendChild(modal);
        }

        // Setup modal close functionality
        const closeBtn = modal.querySelector('.close-modal');
        const modalOverlay = modal.querySelector('.modal-overlay');
        
        [closeBtn, modalOverlay].forEach(element => {
            if (element) {
                element.addEventListener('click', () => {
                    modal.classList.add('hidden');
                });
            }
        });

        // Setup generate new address button
        const generateBtn = modal.querySelector('#generate-address-btn');
        if (generateBtn) {
            generateBtn.addEventListener('click', () => {
                this.generateNewAddress();
            });
        }

        // Setup asset selector
        const assetSelect = modal.querySelector('#deposit-asset-select');
        if (assetSelect) {
            assetSelect.addEventListener('change', (e) => {
                this.updateDepositAddress(e.target.value);
            });
        }
    }

    // Create deposit modal HTML
    createDepositModal() {
        const modal = document.createElement('div');
        modal.id = 'deposit-modal';
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 hidden';
        
        modal.innerHTML = `
            <div class="modal-overlay absolute inset-0"></div>
            <div class="bg-gray-800 rounded-lg p-6 w-full max-w-md relative z-10 mx-4">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="text-xl font-bold text-white">Deposit Crypto</h3>
                    <button class="close-modal text-gray-400 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <div class="space-y-4">
                    <div>
                        <label class="block text-gray-300 text-sm font-medium mb-2">Select Asset</label>
                        <select id="deposit-asset-select" class="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white">
                            <option value="bitcoin">Bitcoin (BTC)</option>
                            <option value="ethereum">Ethereum (ETH)</option>
                            <option value="tether">Tether (USDT)</option>
                            <option value="usd-coin">USD Coin (USDC)</option>
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-gray-300 text-sm font-medium mb-2">Deposit Address</label>
                        <div class="bg-gray-700 rounded-lg p-3 border border-gray-600">
                            <div id="deposit-address" class="text-white font-mono text-sm break-all"></div>
                            <button id="copy-address-btn" class="mt-2 text-blue-400 hover:text-blue-300 text-sm">
                                <i class="fas fa-copy mr-1"></i>Copy Address
                            </button>
                        </div>
                    </div>
                    
                    <div class="text-center">
                        <div id="deposit-qr-code" class="bg-white p-4 rounded-lg inline-block"></div>
                    </div>
                    
                    <button id="generate-address-btn" class="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors">
                        <i class="fas fa-refresh mr-2"></i>Generate New Address
                    </button>
                    
                    <div class="bg-yellow-500/20 border border-yellow-500 rounded-lg p-3">
                        <p class="text-yellow-300 text-sm">
                            <i class="fas fa-info-circle mr-1"></i>
                            Only send the selected cryptocurrency to this address. Sending other assets may result in permanent loss.
                        </p>
                    </div>
                </div>
            </div>
        `;
        
        return modal;
    }

    // Open deposit modal
    openDepositModal(cryptoId = 'bitcoin') {
        const modal = document.getElementById('deposit-modal');
        if (!modal) return;
        
        // Set the selected asset
        const assetSelect = modal.querySelector('#deposit-asset-select');
        if (assetSelect) {
            assetSelect.value = cryptoId;
        }
        
        // Update address and QR code
        this.updateDepositAddress(cryptoId);
        
        // Show modal
        modal.classList.remove('hidden');
    }

    // Update deposit address and QR code
    updateDepositAddress(cryptoId) {
        const addresses = this.depositAddresses[cryptoId];
        if (!addresses || addresses.length === 0) return;
        
        const currentIndex = this.currentAddressIndex[cryptoId] || 0;
        const address = addresses[currentIndex];
        
        // Update address display
        const addressElement = document.getElementById('deposit-address');
        if (addressElement) {
            addressElement.textContent = address;
        }
        
        // Update QR code
        this.generateQRCode(address);
        
        // Setup copy functionality
        this.setupCopyAddress(address);
    }

    // Generate new address (cycle through available addresses)
    generateNewAddress() {
        const assetSelect = document.getElementById('deposit-asset-select');
        if (!assetSelect) return;
        
        const cryptoId = assetSelect.value;
        const addresses = this.depositAddresses[cryptoId];
        
        if (!addresses || addresses.length === 0) return;
        
        // Move to next address
        this.currentAddressIndex[cryptoId] = (this.currentAddressIndex[cryptoId] + 1) % addresses.length;
        
        // Update display
        this.updateDepositAddress(cryptoId);
        
        // Show feedback
        this.showAddressGenerated();
    }

    // Generate QR code for address
    generateQRCode(address) {
        const qrContainer = document.getElementById('deposit-qr-code');
        if (!qrContainer) return;
        
        // Clear previous QR code
        qrContainer.innerHTML = '';
        
        // Generate new QR code using QRCode.js library
        try {
            new QRCode(qrContainer, {
                text: address,
                width: 150,
                height: 150,
                colorDark: "#000000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
        } catch (error) {
            // Fallback if QRCode library not available
            qrContainer.innerHTML = `<div class="w-32 h-32 bg-gray-600 flex items-center justify-center text-white text-sm">QR Code for: ${address.substring(0, 10)}...</div>`;
        }
    }

    // Setup copy address functionality
    setupCopyAddress(address) {
        const copyBtn = document.getElementById('copy-address-btn');
        if (!copyBtn) return;
        
        copyBtn.onclick = async () => {
            try {
                await navigator.clipboard.writeText(address);
                copyBtn.innerHTML = '<i class="fas fa-check mr-1"></i>Copied!';
                copyBtn.className = 'mt-2 text-green-400 hover:text-green-300 text-sm';
                
                setTimeout(() => {
                    copyBtn.innerHTML = '<i class="fas fa-copy mr-1"></i>Copy Address';
                    copyBtn.className = 'mt-2 text-blue-400 hover:text-blue-300 text-sm';
                }, 2000);
            } catch (error) {
                console.error('Failed to copy address:', error);
            }
        };
    }

    // Show address generated feedback
    showAddressGenerated() {
        const generateBtn = document.getElementById('generate-address-btn');
        if (!generateBtn) return;
        
        const originalText = generateBtn.innerHTML;
        generateBtn.innerHTML = '<i class="fas fa-check mr-2"></i>New Address Generated!';
        generateBtn.className = 'w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg transition-colors';
        
        setTimeout(() => {
            generateBtn.innerHTML = originalText;
            generateBtn.className = 'w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors';
        }, 2000);
    }

    // Load fallback data if API fails
    loadFallbackData() {
        this.cryptoData = [
            { id: 'bitcoin', asset: 'Bitcoin', ticker: 'BTC', price: 42500, change: 2.5 },
            { id: 'ethereum', asset: 'Ethereum', ticker: 'ETH', price: 2800, change: -1.2 },
            { id: 'tether', asset: 'Tether', ticker: 'USDT', price: 1.00, change: 0.01 },
            { id: 'usd-coin', asset: 'USD Coin', ticker: 'USDC', price: 1.00, change: -0.01 }
        ];
        
        this.depositAddresses = {
            'bitcoin': ['bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh'],
            'ethereum': ['0x742f35Cc6bf2f5e8F6F1e8e0F5B2F3d3f5e6F7A8'],
            'tether': ['0x742f35Cc6bf2f5e8F6F1e8e0F5B2F3d3f5e6F7A8'],
            'usd-coin': ['0x742f35Cc6bf2f5e8F6F1e8e0F5B2F3d3f5e6F7A8']
        };
        
        this.updatePriceDisplay();
        console.log('Using fallback crypto data');
    }

    // Cleanup function
    destroy() {
        if (this.priceUpdateInterval) {
            clearInterval(this.priceUpdateInterval);
        }
    }
}

// Initialize crypto manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.cryptoManager = new CryptoManager();
    window.cryptoManager.initializeCrypto();
});

// Add QR Code library if not already included
if (typeof QRCode === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js';
    document.head.appendChild(script);
}