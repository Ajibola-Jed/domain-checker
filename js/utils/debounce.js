// Debounce utility function for JEX Domain Checker
function debounce(func, wait, immediate = false) {
    let timeout;
    
    return function executedFunction(...args) {
        const later = () => {
            timeout = null;
            if (!immediate) func(...args);
        };
        
        const callNow = immediate && !timeout;
        
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        
        if (callNow) func(...args);
    };
}

// Advanced debounce with cancel capability
class Debouncer {
    constructor(func, wait = 300, immediate = false) {
        this.func = func;
        this.wait = wait;
        this.immediate = immediate;
        this.timeout = null;
        this.result = null;
    }

    execute(...args) {
        const later = () => {
            this.timeout = null;
            if (!this.immediate) {
                this.result = this.func.apply(this, args);
            }
        };

        const callNow = this.immediate && !this.timeout;

        clearTimeout(this.timeout);
        this.timeout = setTimeout(later, this.wait);

        if (callNow) {
            this.result = this.func.apply(this, args);
        }

        return this.result;
    }

    cancel() {
        clearTimeout(this.timeout);
        this.timeout = null;
    }

    flush() {
        if (this.timeout) {
            clearTimeout(this.timeout);
            this.result = this.func.apply(this);
            this.timeout = null;
        }
        return this.result;
    }

    pending() {
        return !!this.timeout;
    }
}

// Throttle function for limiting execution frequency
function throttle(func, limit) {
    let inThrottle;
    
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Export for use in other modules (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { debounce, Debouncer, throttle };
}