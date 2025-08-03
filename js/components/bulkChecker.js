// JEX Domain Checker - Bulk Checker Component
class BulkChecker {
    constructor(options = {}) {
        this.options = {
            maxConcurrent: 5,           // Maximum concurrent requests
            requestDelay: 100,          // Delay between requests (ms)
            retryAttempts: 3,           // Number of retry attempts
            retryDelay: 1000,           // Delay between retries (ms)
            timeout: 10000,             // Request timeout (ms)
            onProgress: null,           // Progress callback
            onComplete: null,           // Completion callback
            onError: null,              // Error callback
            onSingleResult: null,       // Single domain result callback
            ...options
        };

        this.isChecking = false;
        this.currentBatch = [];
        this.results = [];
        this.processed = 0;
        this.total = 0;
        this.errors = 0;
        this.abortController = null;
    }

    async checkDomains(domains) {
        if (this.isChecking) {
            throw new Error('Bulk check already in progress');
        }

        if (!Array.isArray(domains) || domains.length === 0) {
            throw new Error('Invalid domains array');
        }

        this.reset();
        this.currentBatch = [...domains];
        this.total = domains.length;
        this.isChecking = true;
        this.abortController = new AbortController();

        try {
            await this.processBatch();
            this.onComplete();
            return this.results;
        } catch (error) {
            this.onError(error);
            throw error;
        } finally {
            this.isChecking = false;
            this.abortController = null;
        }
    }

    async processBatch() {
        const batches = this.createBatches(this.currentBatch, this.options.maxConcurrent);
        
        for (const batch of batches) {
            if (this.abortController?.signal.aborted) {
                throw new Error('Bulk check was cancelled');
            }

            const promises = batch.map(domain => this.checkSingleDomain(domain));
            await Promise.allSettled(promises);

            // Add delay between batches
            if (this.options.requestDelay > 0) {
                await this.delay(this.options.requestDelay);
            }
        }
    }

    async checkSingleDomain(domain) {
        let attempts = 0;
        let lastError = null;

        while (attempts < this.options.retryAttempts) {
            try {
                if (this.abortController?.signal.aborted) {
                    throw new Error('Request cancelled');
                }

                const result = await this.performDomainCheck(domain);
                this.handleSingleResult(domain, result);
                return result;

            } catch (error) {
                lastError = error;
                attempts++;
                
                if (attempts < this.options.retryAttempts) {
                    await this.delay(this.options.retryDelay);
                } else {
                    this.handleSingleError(domain, error);
                }
            }
        }

        throw lastError;
    }

    async performDomainCheck(domain) {
        // This is where you'd integrate with your actual API
        // For now, let's create a mock implementation
        
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error(`Timeout checking ${domain}`));
            }, this.options.timeout);

            // Simulate API call
            setTimeout(() => {
                clearTimeout(timeout);
                
                if (this.abortController?.signal.aborted) {
                    reject(new Error('Request cancelled'));
                    return;
                }

                // Mock result - replace with actual API call
                const mockResult = this.generateMockResult(domain);
                resolve(mockResult);
            }, Math.random() * 2000 + 500); // Random delay 500-2500ms
        });
    }

    generateMockResult(domain) {
        // Mock implementation - replace with your actual API integration
        const isAvailable = Math.random() > 0.6; // 40% chance of being available
        const tld = domain.split('.').pop();
        
        const result = {
            domain: domain,
            available: isAvailable,
            checkedAt: new Date().toISOString(),
            checkDuration: Math.floor(Math.random() * 2000) + 500
        };

        if (isAvailable) {
            // Add pricing info for available domains
            result.price = this.generateMockPrice(tld);
            result.registrars = this.generateMockRegistrars(domain);
        } else {
            // Add WHOIS info for taken domains
            result.whoisData = this.generateMockWhois(domain);
        }

        return result;
    }

    generateMockPrice(tld) {
        const prices = {
            'com': '$12.99',
            'net': '$14.99',
            'org': '$13.99',
            'io': '$35.99',
            'co': '$32.99',
            'ai': '$89.99',
            'app': '$18.99',
            'dev': '$15.99'
        };
        return prices[tld] || '$19.99';
    }

    generateMockRegistrars(domain) {
        return [
            { name: 'GoDaddy', price: '$12.99' },
            { name: 'Namecheap', price: '$11.99' },
            { name: 'Google Domains', price: '$12.00' }
        ];
    }

    generateMockWhois(domain) {
        return {
            registrar: 'Example Registrar Inc.',
            registeredDate: '2020-01-15',
            expiryDate: '2025-01-15',
            nameServers: ['ns1.example.com', 'ns2.example.com']
        };
    }

    handleSingleResult(domain, result) {
        this.results.push(result);
        this.processed++;
        this.updateProgress();

        if (this.options.onSingleResult) {
            this.options.onSingleResult(result, this.processed, this.total);
        }
    }

    handleSingleError(domain, error) {
        this.errors++;
        this.processed++;
        
        const errorResult = {
            domain: domain,
            available: undefined,
            error: error.message || 'Unknown error',
            checkedAt: new Date().toISOString()
        };

        this.results.push(errorResult);
        this.updateProgress();

        if (this.options.onSingleResult) {
            this.options.onSingleResult(errorResult, this.processed, this.total);
        }
    }

    updateProgress() {
        if (this.options.onProgress) {
            const progress = {
                processed: this.processed,
                total: this.total,
                percentage: Math.round((this.processed / this.total) * 100),
                errors: this.errors,
                remaining: this.total - this.processed
            };
            this.options.onProgress(progress);
        }
    }

    onComplete() {
        if (this.options.onComplete) {
            const summary = {
                total: this.total,
                processed: this.processed,
                errors: this.errors,
                available: this.results.filter(r => r.available === true).length,
                taken: this.results.filter(r => r.available === false).length,
                results: this.results
            };
            this.options.onComplete(summary);
        }
    }

    onError(error) {
        if (this.options.onError) {
            this.options.onError(error, {
                processed: this.processed,
                total: this.total,
                results: this.results
            });
        }
    }

    createBatches(array, batchSize) {
        const batches = [];
        for (let i = 0; i < array.length; i += batchSize) {
            batches.push(array.slice(i, i + batchSize));
        }
        return batches;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    reset() {
        this.results = [];
        this.processed = 0;
        this.total = 0;
        this.errors = 0;
        this.currentBatch = [];
    }

    cancel() {
        if (this.isChecking && this.abortController) {
            this.abortController.abort();
            this.isChecking = false;
        }
    }

    getProgress() {
        return {
            isChecking: this.isChecking,
            processed: this.processed,
            total: this.total,
            percentage: this.total > 0 ? Math.round((this.processed / this.total) * 100) : 0,
            errors: this.errors,
            remaining: this.total - this.processed
        };
    }

    getResults() {
        return [...this.results];
    }

    // Integration method for your actual API
    setApiMethod(apiMethod) {
        if (typeof apiMethod !== 'function') {
            throw new Error('API method must be a function');
        }
        this.performDomainCheck = apiMethod;
    }

    // Method to integrate with your existing API
    async integrateWithAPI(domain) {
        // Example integration with your api.js
        if (window.api && typeof window.api.checkDomain === 'function') {
            try {
                const result = await window.api.checkDomain(domain);
                return result;
            } catch (error) {
                throw new Error(`API error for ${domain}: ${error.message}`);
            }
        }
        
        // Fallback to mock if no API available
        return this.generateMockResult(domain);
    }

    // Utility method to validate domains before checking
    validateDomains(domains) {
        const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
        
        const valid = [];
        const invalid = [];

        domains.forEach(domain => {
            const cleanDomain = domain.trim().toLowerCase();
            if (domainRegex.test(cleanDomain)) {
                valid.push(cleanDomain);
            } else {
                invalid.push(cleanDomain);
            }
        });

        return { valid, invalid };
    }

    // Method to get statistics about the current or last batch
    getStatistics() {
        const available = this.results.filter(r => r.available === true).length;
        const taken = this.results.filter(r => r.available === false).length;
        const errors = this.results.filter(r => r.error).length;
        
        return {
            total: this.results.length,
            available,
            taken,
            errors,
            availablePercentage: this.results.length > 0 ? Math.round((available / this.results.length) * 100) : 0,
            takenPercentage: this.results.length > 0 ? Math.round((taken / this.results.length) * 100) : 0,
            errorPercentage: this.results.length > 0 ? Math.round((errors / this.results.length) * 100) : 0
        };
    }

    // Export results in different formats
    exportResults(format = 'json') {
        switch (format.toLowerCase()) {
            case 'csv':
                return this.exportToCSV();
            case 'json':
            default:
                return JSON.stringify(this.results, null, 2);
        }
    }

    exportToCSV() {
        const headers = ['Domain', 'Available', 'Price', 'Error', 'Checked At'];
        const rows = this.results.map(result => [
            result.domain,
            result.available === true ? 'Yes' : result.available === false ? 'No' : 'Error',
            result.price || '',
            result.error || '',
            result.checkedAt
        ]);

        return [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BulkChecker;
}

// Make available globally
if (typeof window !== 'undefined') {
    window.BulkChecker = BulkChecker;
}