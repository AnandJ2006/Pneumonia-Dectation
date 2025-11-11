/**
 * Main JavaScript for PneumoScan
 * Handles UI interactions, theme toggling, and file uploads
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize theme
  initTheme();
  
  // Initialize file upload functionality
  initFileUpload();
  
  // Initialize scroll animations
  initScrollAnimations();
  
  // Initialize tooltips
  initTooltips();
  
  // Show page content now that JS is loaded
  document.documentElement.classList.remove('no-js');
  document.documentElement.classList.add('js');
  
  // Hide loader
  const loader = document.getElementById('page-loader');
  if (loader) {
    loader.style.opacity = '0';
    setTimeout(() => {
      loader.style.display = 'none';
    }, 300);
  }
});

/**
 * Initialize theme functionality
 */
function initTheme() {
  const themeToggle = document.querySelector('.theme-toggle');
  if (!themeToggle) return;
  
  // Set initial theme based on preference
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
    document.documentElement.classList.add('dark-mode');
    const icon = themeToggle.querySelector('i');
    if (icon) {
      icon.classList.replace('fa-moon', 'fa-sun');
    }
  }
  
  // Add click event to toggle theme
  themeToggle.addEventListener('click', toggleTheme);
}

/**
 * Toggle between light and dark theme
 */
function toggleTheme() {
  const html = document.documentElement;
  const themeToggle = document.querySelector('.theme-toggle i');
  
  // Toggle dark mode class
  html.classList.toggle('dark-mode');
  
  // Update icon and save preference
  if (html.classList.contains('dark-mode')) {
    themeToggle.classList.replace('fa-moon', 'fa-sun');
    localStorage.setItem('theme', 'dark');
  } else {
    themeToggle.classList.replace('fa-sun', 'fa-moon');
    localStorage.setItem('theme', 'light');
  }
  
  // Add animation to the toggle button
  themeToggle.style.transform = 'scale(1.2) rotate(30deg)';
  setTimeout(() => {
    themeToggle.style.transform = 'scale(1) rotate(0)';
  }, 200);
}

/**
 * Initialize file upload functionality
 */
function initFileUpload() {
  const fileInput = document.getElementById('fileInput');
  const fileLabel = document.querySelector('.file-label');
  const uploadArea = document.querySelector('.upload-area');
  const uploadForm = document.getElementById('uploadForm');
  const analyzeBtn = document.getElementById('analyzeBtn');
  
  if (!fileInput || !fileLabel || !uploadArea || !uploadForm) return;
  
  // Prevent default drag behaviors
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    uploadArea.addEventListener(eventName, preventDefaults, false);
  });
  
  // Highlight drop zone when item is dragged over it
  ['dragenter', 'dragover'].forEach(eventName => {
    uploadArea.addEventListener(eventName, highlight, false);
  });
  
  // Remove highlight when item leaves drop zone
  ['dragleave', 'drop'].forEach(eventName => {
    uploadArea.addEventListener(eventName, unhighlight, false);
  });
  
  // Handle dropped files
  uploadArea.addEventListener('drop', handleDrop, false);
  
  // Handle file selection via button
  fileInput.addEventListener('change', function() {
    if (this.files.length) {
      handleFiles(this.files);
    }
  });
  
  // Form submission handling with loading state
  uploadForm.addEventListener('submit', function(e) {
    if (analyzeBtn) {
      analyzeBtn.disabled = true;
      analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Analyzing...';
      analyzeBtn.classList.add('loading');
    }
  });
  
  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }
  
  function highlight() {
    uploadArea.classList.add('dragover');
  }
  
  function unhighlight() {
    uploadArea.classList.remove('dragover');
  }
  
  function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length) {
      fileInput.files = files;
      handleFiles(files);
    }
  }
  
  function handleFiles(files) {
    const file = files[0];
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      showError('Please upload a valid image file (JPG, JPEG, or PNG)');
      return;
    }
    
    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      showError('File is too large. Maximum size is 5MB.');
      return;
    }
    
    // Update UI with selected file
    fileLabel.querySelector('span').textContent = file.name;
    fileLabel.classList.add('has-file');
    
    // Show preview if it's an image
    if (file.type.startsWith('image/')) {
      showImagePreview(file);
    }
  }
  
  function showImagePreview(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
      // Remove any existing preview
      const existingPreview = fileLabel.querySelector('.image-preview');
      if (existingPreview) {
        existingPreview.remove();
      }
      
      // Create preview element
      const preview = document.createElement('div');
      preview.className = 'image-preview';
      preview.innerHTML = `
        <img src="${e.target.result}" alt="Preview of ${file.name}">
        <button type="button" class="btn-remove-preview" aria-label="Remove image">
          <i class="fas fa-times"></i>
        </button>
      `;
      
      // Add event listener to remove button
      const removeBtn = preview.querySelector('.btn-remove-preview');
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        preview.remove();
        fileInput.value = '';
        fileLabel.querySelector('span').textContent = 'Drag & drop your X-ray image here or browse files';
        fileLabel.classList.remove('has-file');
      });
      
      fileLabel.appendChild(preview);
    };
    
    reader.readAsDataURL(file);
  }
  
  function showError(message) {
    // Remove any existing error messages
    const existingError = document.querySelector('.error-message');
    if (existingError) {
      existingError.remove();
    }
    
    // Create and show new error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message animate-fade-in';
    errorDiv.setAttribute('role', 'alert');
    errorDiv.setAttribute('aria-live', 'assertive');
    errorDiv.innerHTML = `
      <i class="fas fa-exclamation-circle" aria-hidden="true"></i>
      <p>${message}</p>
    `;
    
    uploadForm.parentNode.insertBefore(errorDiv, uploadForm.nextSibling);
    
    // Auto-remove error after 5 seconds
    setTimeout(() => {
      errorDiv.style.opacity = '0';
      setTimeout(() => {
        errorDiv.remove();
      }, 300);
    }, 5000);
  }
}

/**
 * Initialize scroll animations
 */
function initScrollAnimations() {
  const animateOnScroll = () => {
    const elements = document.querySelectorAll('.animate-on-scroll');
    
    elements.forEach(element => {
      const elementTop = element.getBoundingClientRect().top;
      const windowHeight = window.innerHeight;
      
      if (elementTop < windowHeight - 100) {
        element.classList.add('animate-fade-in');
      }
    });
  };
  
  // Initial check
  animateOnScroll();
  
  // Add scroll event listener
  window.addEventListener('scroll', animateOnScroll);
}

/**
 * Initialize tooltips
 */
function initTooltips() {
  const tooltipTriggers = document.querySelectorAll('[data-tooltip]');
  
  tooltipTriggers.forEach(trigger => {
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = trigger.getAttribute('data-tooltip');
    
    // Position tooltip
    const updatePosition = () => {
      const rect = trigger.getBoundingClientRect();
      tooltip.style.top = `${rect.top - tooltip.offsetHeight - 10}px`;
      tooltip.style.left = `${rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2)}px`;
    };
    
    // Show tooltip on hover
    trigger.addEventListener('mouseenter', () => {
      document.body.appendChild(tooltip);
      updatePosition();
      tooltip.classList.add('show');
    });
    
    // Hide tooltip on mouse leave
    trigger.addEventListener('mouseleave', () => {
      tooltip.classList.remove('show');
      setTimeout(() => {
        if (document.body.contains(tooltip)) {
          document.body.removeChild(tooltip);
        }
      }, 200);
    });
    
    // Update position on window resize
    window.addEventListener('resize', updatePosition);
  });
}

/**
 * Smooth scroll to element
 * @param {string} selector - CSS selector of the element to scroll to
 * @param {Object} options - Scroll options
 */
function smoothScroll(selector, options = {}) {
  const target = document.querySelector(selector);
  if (!target) return;
  
  const defaultOptions = {
    offset: 0,
    duration: 800,
    easing: 'easeInOutCubic',
    ...options
  };
  
  const start = window.pageYOffset;
  const targetPosition = target.getBoundingClientRect().top + window.pageYOffset;
  const distance = targetPosition - start - defaultOptions.offset;
  let startTime = null;
  
  // Easing functions
  const easingFunctions = {
    easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
    },
    easeOutCubic(t) {
      return (--t) * t * t + 1;
    },
    easeInOutQuad(t) {
      return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }
  };
  
  // Animation function
  function animation(currentTime) {
    if (startTime === null) startTime = currentTime;
    const timeElapsed = currentTime - startTime;
    const run = easingFunctions[defaultOptions.easing](Math.min(timeElapsed / defaultOptions.duration, 1));
    
    window.scrollTo(0, start + distance * run);
    
    if (timeElapsed < defaultOptions.duration) {
      requestAnimationFrame(animation);
    }
  }
  
  requestAnimationFrame(animation);
}
