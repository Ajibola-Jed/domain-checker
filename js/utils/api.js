// JEX Domain Checker - API Service
class DomainAPI {
    constructor() {
        this.baseURL = 'https://api.domainsdb.info/v1';
        this.cache = new Map();
        this.rateLimitDelay = 100; // ms between requests
        this.lastRequestTime = 0;
        
        // Popular domains for realistic simulation
        this.popularDomains = [
            'google', 'facebook', 'youtube', 'amazon', 'wikipedia', 'twitter',
            'instagram', 'linkedin', 'netflix', 'github', 'stackoverflow',
            'microsoft', 'apple', 'reddit', 'zoom', 'slack', 'spotify'
        ];
    }

    async checkDomain(domain) {
        // Check cache first
        if (this.cache.has(domain)) {
            console.log(`📋 Cache hit for ${domain}`);
            return this.cache.get(domain);
        }

        // Rate limiting
        await this.respectRateLimit();

        try {
            // For demo purposes, we'll simulate the API response
            // In production, you'd replace this with actual API calls
            const result = await this.simulateDomainCheck(domain);
            
            // Cache the result
            this.cache.set(domain, result);
            
            console.log(`✅ Domain check completed for ${domain}:`, result);
            return result;
            
        } catch (error) {
            console.error(`❌ Error checking domain ${domain}:`, error);
            throw new Error(`Failed to check domain ${domain}: ${error.message}`);
        }
    }

    async simulateDomainCheck(domain) {
        // Simulate network delay
        await this.delay(300 + Math.random() * 700);

        const domainParts = domain.split('.');
        const baseName = domainParts[0].toLowerCase();
        const tld = domainParts[1].toLowerCase();

        // Simulate realistic availability based on domain popularity
        let available = true;
        
        // Popular domains are usually taken
        if (this.popularDomains.includes(baseName)) {
            available = false;
        }
        
        // Short domains (1-3 chars) are usually taken
        if (baseName.length <= 3) {
            available = false;
        }
        
        // Common words are often taken for .com
        const commonWords = ['app', 'web', 'site', 'online', 'digital', 'tech', 'pro'];
        if (tld === 'com' && commonWords.includes(baseName)) {
            available = Math.random() > 0.7; // 30% chance of being available
        }
        
        // Premium TLDs have higher availability
        const premiumTlds = ['io', 'ai', 'dev', 'app'];
        if (premiumTlds.includes(tld)) {
            available = Math.random() > 0.4; // 60% chance of being available
        }
        
        // Random factor for other cases
        if (available && baseName.length > 8) {
            available = Math.random() > 0.3; // 70% chance for long domains
        } else if (available) {
            available = Math.random() > 0.6; // 40% chance for medium domains
        }

        const result = {
            domain: domain,
            available: available,
            status: available ? 'available' : 'registered',
            checkedAt: new Date().toISOString()
        };

        // Add additional data for registered domains
        if (!available) {
            result.registeredDate = this.generateRandomDate(2010, 2023);
            result.expiryDate = this.generateRandomDate(2024, 2026);
            result.registrar = this.getRandomRegistrar();
            result.nameServers = this.generateNameServers();
        }

        return result;
    }

    async respectRateLimit() {
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;
        
        if (timeSinceLastRequest < this.rateLimitDelay) {
            const delayNeeded = this.rateLimitDelay - timeSinceLastRequest;
            await this.delay(delayNeeded);
        }
        
        this.lastRequestTime = Date.now();
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    generateRandomDate(startYear, endYear) {
        const start = new Date(startYear, 0, 1);
        const end = new Date(endYear, 11, 31);
        const randomTime = start.getTime() + Math.random() * (end.getTime() - start.getTime());
        return new Date(randomTime).toISOString().split('T')[0];
    }

    getRandomRegistrar() {
        const registrars = [
            'GoDaddy LLC',
            'Namecheap Inc.',
            'Google Domains',
            'Amazon Registrar',
            'Cloudflare Inc.',
            'Network Solutions',
            'Tucows Inc.',
            'Dynadot LLC'
        ];
        return registrars[Math.floor(Math.random() * registrars.length)];
    }

    generateNameServers() {
        const providers = [
            ['ns1.godaddy.com', 'ns2.godaddy.com'],
            ['dns1.namecheap.com', 'dns2.namecheap.com'],
            ['ns-cloud-a1.googledomains.com', 'ns-cloud-a2.googledomains.com'],
            ['ns1.cloudflare.com', 'ns2.cloudflare.com'],
            ['a.dns.hostinger.com', 'b.dns.hostinger.com']
        ];
        return providers[Math.floor(Math.random() * providers.length)];
    }

    // Method to check multiple domains at once
    async checkMultipleDomains(domains) {
        console.log(`🔍 Checking ${domains.length} domains...`);
        
        // Process in batches to avoid overwhelming the API
        const batchSize = 5;
        const results = [];
        
        for (let i = 0; i < domains.length; i += batchSize) {
            const batch = domains.slice(i, i + batchSize);
            const batchPromises = batch.map(domain => this.checkDomain(domain));
            
            try {
                const batchResults = await Promise.all(batchPromises);
                results.push(...batchResults);
                
                // Brief pause between batches
                if (i + batchSize < domains.length) {
                    await this.delay(200);
                }
            } catch (error) {
                console.error(`Error in batch ${i / batchSize + 1}:`, error);
                // Continue with next batch even if one fails
            }
        }
        
        return results;
    }

    // Clear cache method
    clearCache() {
        this.cache.clear();
        console.log('🗑️ API cache cleared');
    }

    // Get cache statistics
    getCacheStats() {
        return {
            size: this.cache.size,
            domains: Array.from(this.cache.keys())
        };
    }

    // Method to get domain suggestions based on availability
    async getDomainSuggestions(baseDomain, tlds = ['com', 'net', 'org']) {
        const suggestions = [];
        const prefixes = ['get', 'my', 'the', 'go', 'new', 'best'];
        const suffixes = ['app', 'hub', 'pro', 'online', 'web', 'site'];
        
        // Check original with different TLDs
        for (const tld of tlds) {
            const domain = `${baseDomain}.${tld}`;
            try {
                const result = await this.checkDomain(domain);
                if (result.available) {
                    suggestions.push(domain);
                }
            } catch (error) {
                console.warn(`Failed to check suggestion ${domain}`);
            }
        }
        
        // Check with prefixes
        for (const prefix of prefixes.slice(0, 3)) {
            const domain = `${prefix}${baseDomain}.com`;
            try {
                const result = await this.checkDomain(domain);
                if (result.available) {
                    suggestions.push(domain);
                }
            } catch (error) {
                console.warn(`Failed to check suggestion ${domain}`);
            }
        }
        
        // Check with suffixes
        for (const suffix of suffixes.slice(0, 3)) {
            const domain = `${baseDomain}${suffix}.com`;
            try {
                const result = await this.checkDomain(domain);
                if (result.available) {
                    suggestions.push(domain);
                }
            } catch (error) {
                console.warn(`Failed to check suggestion ${domain}`);
            }
        }
        
        return suggestions.slice(0, 8); // Return max 8 suggestions
    }

    // Health check method
    async healthCheck() {
        try {
            await this.delay(100);
            return {
                status: 'healthy',
                timestamp: new Date().toISOString(),
                cacheSize: this.cache.size
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

// Export for use in other modules (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DomainAPI;
}