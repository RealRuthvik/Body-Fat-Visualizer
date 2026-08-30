document.addEventListener("DOMContentLoaded", function() {
    const slider = document.getElementById('bf-slider');
    const display = document.getElementById('bf-display');
    const bodyImage = document.getElementById('body-image');
    const genderRadios = document.getElementsByName('gender');
    const bfDescription = document.getElementById('bf-description');
    
    // Calculator elements
    const ageInput = document.getElementById('calc-age');
    const heightInput = document.getElementById('calc-height');
    const heightInInput = document.getElementById('calc-height-in');
    const weightInput = document.getElementById('calc-weight');
    const heightUnit = document.getElementById('height-unit');
    const weightUnit = document.getElementById('weight-unit');
    const bmiResult = document.getElementById('bmi-result');
    const bmrResult = document.getElementById('bmr-result');
    const labelSpans = document.querySelectorAll('.slider-labels span');
    
    // The possible body fat percentages corresponding to the slider values (0 to 6)
    const sliderLabels = ['< 10', '10', '15', '20', '25', '30', '35', '40', '45', '> 45'];
    const imageKeys = [5, 10, 15, 20, 25, 30, 35, 40, 45, 60];
    
    // Toggle gender on image click
    bodyImage.addEventListener('click', function() {
        if (genderRadios[0].checked) {
            genderRadios[1].checked = true;
        } else {
            genderRadios[0].checked = true;
        }
        updateVisualizer();
    });
    bodyImage.style.cursor = 'pointer';
    
    function updateVisualizer() {
        const sliderValue = parseInt(slider.value, 10);
        const labelText = sliderLabels[sliderValue];
        const imageKey = imageKeys[sliderValue];
        
        let selectedGender = 'male';
        for (let radio of genderRadios) {
            if (radio.checked) {
                selectedGender = radio.value;
                break;
            }
        }
        
        // Update display text
        display.textContent = labelText + '% Body Fat';
        
        // Update image
        const imageName = bodyFatData[selectedGender][imageKey];
        // The images are in the static/images/ folder
        bodyImage.src = '/static/images/' + imageName;
        
        // Update description
        bfDescription.textContent = bodyFatText[selectedGender][labelText];
        
        // Update label colors
        labelSpans.forEach(span => {
            span.style.color = '#555';
            span.style.fontWeight = 'normal';
            span.title = '';
        });
        
        // Red for extremes
        labelSpans[0].style.color = 'red';
        labelSpans[0].title = 'Extremely unhealthy';
        labelSpans[9].style.color = 'red';
        labelSpans[9].title = 'Extremely unhealthy';
        
        // Green for ideal
        if (selectedGender === 'female') {
            labelSpans[4].style.color = 'green';
            labelSpans[4].style.fontWeight = 'bold';
            labelSpans[4].title = 'Ideal body fat percentage for normal woman';
        } else {
            labelSpans[2].style.color = 'green';
            labelSpans[2].style.fontWeight = 'bold';
            labelSpans[2].title = 'Ideal body fat percentage for normal man';
        }
        
        // Calculate stats
        calculateStats(selectedGender);
    }
    
    function calculateStats(gender) {
        const age = parseFloat(ageInput.value);
        
        let heightCm = parseFloat(heightInput.value);
        if (heightUnit.value === 'ft') {
            const ft = heightCm || 0;
            const ins = parseFloat(heightInInput.value) || 0;
            heightCm = (ft * 30.48) + (ins * 2.54);
        }
        
        let weightKg = parseFloat(weightInput.value);
        if (weightUnit.value === 'lbs') {
            weightKg = weightKg / 2.20462;
        }

        if (!age || !heightCm || !weightKg) {
            bmiResult.textContent = '--';
            bmrResult.textContent = '--';
            return;
        }

        // BMI Calculation
        const heightM = heightCm / 100;
        const bmi = weightKg / (heightM * heightM);
        bmiResult.textContent = bmi.toFixed(1);
        
        if (bmi < 18.5) {
            bmiResult.style.color = '#d4af37'; // Darker yellow for visibility
        } else if (bmi < 25) {
            bmiResult.style.color = '#00aa00'; // Normal
        } else if (bmi < 30) {
            bmiResult.style.color = '#ff8c00'; // Overweight
        } else {
            bmiResult.style.color = '#cc0000'; // Obese
        }

        // BMR Calculation (Mifflin-St Jeor)
        let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
        if (gender === 'male') {
            bmr += 5;
        } else {
            bmr -= 161;
        }
        bmrResult.textContent = Math.round(bmr);
    }

    // Handle unit changes
    heightUnit.addEventListener('change', function() {
        if (this.value === 'ft') {
            heightInInput.style.display = 'block';
            heightInput.value = Math.floor((parseFloat(heightInput.value) || 175) / 30.48);
            heightInInput.value = 0;
        } else {
            heightInInput.style.display = 'none';
            const ft = parseFloat(heightInput.value) || 0;
            const ins = parseFloat(heightInInput.value) || 0;
            heightInput.value = Math.round((ft * 30.48) + (ins * 2.54));
        }
        updateVisualizer();
    });
    
    weightUnit.addEventListener('change', function() {
        if (this.value === 'lbs') {
            weightInput.value = Math.round((parseFloat(weightInput.value) || 70) * 2.20462);
        } else {
            weightInput.value = Math.round((parseFloat(weightInput.value) || 154) / 2.20462);
        }
        updateVisualizer();
    });

    // Attach event listeners
    slider.addEventListener('input', updateVisualizer);
    
    [ageInput, heightInput, heightInInput, weightInput].forEach(input => {
        input.addEventListener('input', updateVisualizer);
    });
    
    for (let radio of genderRadios) {
        radio.addEventListener('change', updateVisualizer);
    }
    
    // Initialize
    updateVisualizer();

    // --- Analytics Tracking ---
    let sessionId = 'unknown';
    
    // 1. Log visit on load
    fetch('/api/track/visit', { method: 'POST' })
        .then(res => res.json())
        .then(data => {
            if(data.session_id) {
                sessionId = data.session_id;
                trackEvent('page_view', { path: window.location.pathname });
            }
        })
        .catch(e => console.error("Analytics error", e));

    function trackEvent(eventType, eventData) {
        if(sessionId === 'unknown') return;
        fetch('/api/track/event', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                session_id: sessionId,
                event_type: eventType,
                event_data: eventData
            })
        }).catch(e => console.error("Analytics event error", e));
    }

    function debounce(func, wait) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    for (let radio of genderRadios) {
        radio.addEventListener('change', function() {
            trackEvent('gender_toggle', { gender: this.value });
        });
    }

    bodyImage.addEventListener('click', function() {
        let selectedGender = genderRadios[0].checked ? genderRadios[0].value : genderRadios[1].value;
        trackEvent('gender_toggle', { gender: selectedGender, source: 'image_click' });
    });

    const debouncedSliderTrack = debounce(function(val) {
        let selectedGender = genderRadios[0].checked ? genderRadios[0].value : genderRadios[1].value;
        trackEvent('slider_change', { body_fat: sliderLabels[val], gender: selectedGender });
    }, 1500);
    
    slider.addEventListener('input', function() {
        debouncedSliderTrack(this.value);
    });

    const debouncedCalcTrack = debounce(function() {
        trackEvent('calculator_use', {
            age: ageInput.value,
            height: heightInput.value,
            height_unit: heightUnit.value,
            weight: weightInput.value,
            weight_unit: weightUnit.value
        });
    }, 3000);

    [ageInput, heightInput, heightInInput, weightInput].forEach(input => {
        input.addEventListener('input', debouncedCalcTrack);
    });
    heightUnit.addEventListener('change', debouncedCalcTrack);
    weightUnit.addEventListener('change', debouncedCalcTrack);


    // Share Button Logic
    const shareBtn = document.getElementById('share-btn');
    if (shareBtn) {
        shareBtn.addEventListener('click', function() {
            let selectedGender = genderRadios[0].checked ? genderRadios[0].value : genderRadios[1].value;
            const sliderValue = parseInt(slider.value, 10);
            const key = imageKeys[sliderValue];
            
            let slug = '';
            if (key === 5) {
                slug = `under-10-percent-${selectedGender}-body-fat`;
            } else if (key === 60) {
                slug = `over-45-percent-${selectedGender}-body-fat`;
            } else {
                slug = `${key}-percent-${selectedGender}-body-fat`;
            }
            
            const url = window.location.origin + '/' + slug;
            navigator.clipboard.writeText(url).then(() => {
                const oldText = shareBtn.textContent;
                shareBtn.textContent = 'Copied!';
                shareBtn.style.color = 'green';
                setTimeout(() => {
                    shareBtn.textContent = oldText;
                    shareBtn.style.color = '#333';
                }, 2000);
            }).catch(err => {
                console.error("Could not copy text: ", err);
            });
        });
    }

});
