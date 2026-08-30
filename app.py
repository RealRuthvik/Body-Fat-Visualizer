from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
import uuid
import datetime
import json

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///analytics.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

class PageVisit(db.Model):
    session_id = db.Column(db.String(36), primary_key=True)
    timestamp = db.Column(db.String(50))
    ip_address = db.Column(db.String(50))
    user_agent = db.Column(db.String(255))

class Event(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.String(36))
    event_type = db.Column(db.String(50))
    event_data = db.Column(db.Text)
    timestamp = db.Column(db.String(50))

with app.app_context():
    db.create_all()



# Data structure mapping body fat percentages to images for both genders
body_fat_data = {
    'male': {
        5: '5per_3pose_male.png',
        10: '10per_3pose_male.png',
        15: '15per_3pose_male.png',
        20: '20per_3pose_male.png',
        25: '25per_3pose_male.png',
        30: '30per_3pose_male.png',
        35: '35per_3pose_male.png',
        40: '40per_3pose_male.png',
        45: '45per_3pose_male.png',
        60: '60per_3pose_male.png'
    },
    'female': {
        5: '5per_3pose_female.png',
        10: '10per_3pose_female.png',
        15: '15per_3pose_female.png',
        20: '20per_3pose_female.png',
        25: '25per_3pose_female.png',
        30: '30per_3pose_female.png',
        35: '35per_3pose_female.png',
        40: '40per_3pose_female.png',
        45: '45per_3pose_female.png',
        60: '60per_3pose_female.png'
    }
}

body_fat_text = {
    'male': {
        '< 10': 'Essential fat or very lean. Extreme vascularity and deep muscle separation are visible throughout the entire body, especially the core and arms. This level is highly difficult to maintain and is typically only seen in professional bodybuilders right before competition. Sustaining this level long-term can lead to fatigue, hormonal imbalances, and a weakened immune system.',
        '10': 'Lean and athletic. Muscle definition is very clear, especially in the abdominal area forming a visible "six-pack". Shoulders and arms show distinct separation. This is typical for fitness models. While healthier than sub-10%, it still requires strict dietary discipline and consistent intense training to maintain year-round.',
        '15': 'Fit and healthy. Some muscle definition is visible, but with a slightly softer overall appearance. The abdominal muscles might be faintly visible under good lighting. This is an excellent, sustainable level for most men, providing a good balance between athletic performance, general health, and an unrestricted diet.',
        '20': 'Healthy and normal. Muscle definition is mostly blurred but the body remains relatively lean. A very sustainable body fat level for the general population.',
        '25': 'Average. Muscle definition is mostly gone, and the overall shape is softer. Fat storage around the midsection becomes more noticeable, completely obscuring the abdominal muscles. While perfectly normal for many people, health risks slowly begin to rise if the body fat distribution is primarily visceral (around the organs).',
        '30': 'Slightly overweight. Fat storage is noticeable around the waist and midsection. Moving towards this range might slowly begin to impact overall athletic performance.',
        '35': 'Overweight. Fat is prominently stored around the waist, chest, and face. The body takes on a much rounder appearance. At this stage, physical activity may become noticeably more taxing. Health risks begin to increase significantly, including a higher chance of developing type 2 diabetes and high blood pressure.',
        '40': 'Significantly overweight. Fat accumulation is very noticeable and may begin to affect daily mobility and energy levels.',
        '45': 'Obese. Fat accumulation is substantial across all body areas, including significant visceral fat. Mobility begins to be more noticeably restricted, and everyday tasks may cause shortness of breath. This level carries a high risk for obesity-related health conditions.',
        '> 45': 'High risk. Significant fat accumulation is present across the entire body, severely impacting mobility and daily energy levels. There is a substantially increased risk for severe metabolic and cardiovascular conditions. Consulting with a medical professional for a structured weight management plan is highly recommended.'
    },
    'female': {
        '< 10': 'Dangerously low. Essential fat levels for women are naturally much higher than men to support reproductive health. Reaching this extreme level often requires drastic dehydration and calorie restriction. It can lead to severe hormonal disruptions, loss of menstruation (amenorrhea), osteoporosis, and chronic fatigue. It is not sustainable or healthy.',
        '10': 'Extremely lean. This is comparable to a male at 4-5% body fat. Exceptional muscle definition and vascularity are visible. This level is typical for female bodybuilders exactly on competition day. It requires immense dedication, a highly restrictive diet, and is incredibly difficult (and often unhealthy) to maintain for prolonged periods.',
        '15': 'Athletic and lean. Muscle definition is clearly visible on the arms, shoulders, and core. This represents a highly active, athletic lifestyle. Typical for elite athletes and fitness competitors in their off-season. While healthier than 10%, it still demands strict attention to nutrition and exercise to keep body fat this low.',
        '20': 'Lean and toned. Some muscle definition is visible, representing a healthy athletic lifestyle while maintaining feminine curves.',
        '25': 'Fit and healthy. This is widely considered the most common "ideal" fitness range for women. Feminine curves are present, with slight muscle definition in the arms and legs. It offers a great balance of metabolic health, hormonal stability, and a flexible, sustainable approach to eating and living.',
        '30': 'Average. A typical and normal body composition for many women. The body has a slightly softer appearance but remains within a generally healthy range.',
        '35': 'Average to overweight. The body has a softer appearance with more prominent fat storage, typically centralized around the hips, thighs, and buttocks. While it represents a very common body type, crossing into the higher end of this range can start to introduce gradual increases in cardiovascular and metabolic health risks.',
        '40': 'Overweight. Fat storage is prominent. Transitioning towards this range may begin to slowly increase the risk for metabolic conditions.',
        '45': 'Obese. The body holds a large amount of excess fat tissue. Physical activity and general mobility are often noticeably impaired at this stage. It places a significant burden on the joints and cardiovascular system, increasing the risk for long-term health complications.',
        '> 45': 'High risk. Significant fat accumulation across the body that may begin to interfere with joint health and daily mobility. This level carries a markedly increased risk for metabolic conditions like type 2 diabetes, as well as high blood pressure. Medical guidance and gradual lifestyle changes are recommended for long-term health.'
    }
}

valid_keys = ['5', '10', '15', '20', '25', '30', '35', '40', '45', '60']
slug_map = {}
for g in ['male', 'female']:
    for i, k in enumerate(valid_keys):
        if k == '5':
            slug = f"under-10-percent-{g}-body-fat"
        elif k == '60':
            slug = f"over-45-percent-{g}-body-fat"
        else:
            slug = f"{k}-percent-{g}-body-fat"
        slug_map[slug] = (g, i)

@app.route('/')
def index():
    return render_template('index.html', 
                           body_fat_data=body_fat_data, 
                           body_fat_text=body_fat_text,
                           init_gender='male',
                           init_slider_index=2)

@app.route('/<slug>')
def shared_page(slug):
    if slug in slug_map:
        gender, slider_index = slug_map[slug]
        return render_template('index.html', 
                           body_fat_data=body_fat_data, 
                           body_fat_text=body_fat_text,
                           init_gender=gender,
                           init_slider_index=slider_index)
    from flask import redirect, url_for
    return redirect(url_for('index'))


@app.route('/api/track/visit', methods=['POST'])
def track_visit():
    session_id = str(uuid.uuid4())
    timestamp = datetime.datetime.utcnow().isoformat()
    ip_address = request.remote_addr
    if ip_address and '.' in ip_address:
        parts = ip_address.split('.')
        parts[-1] = '0'
        ip_address = '.'.join(parts)
        
    user_agent = request.headers.get('User-Agent', '')
    
    visit = PageVisit(
        session_id=session_id,
        timestamp=timestamp,
        ip_address=ip_address,
        user_agent=user_agent
    )
    db.session.add(visit)
    db.session.commit()
    
    return jsonify({"session_id": session_id})

@app.route('/api/track/event', methods=['POST'])
def track_event():
    data = request.json
    if not data:
        return jsonify({"error": "No data"}), 400
        
    session_id = data.get('session_id', 'unknown')
    event_type = data.get('event_type', 'unknown')
    event_data = json.dumps(data.get('event_data', {}))
    timestamp = datetime.datetime.utcnow().isoformat()
    
    event = Event(
        session_id=session_id,
        event_type=event_type,
        event_data=event_data,
        timestamp=timestamp
    )
    db.session.add(event)
    db.session.commit()
    
    return jsonify({"status": "success"})

if __name__ == '__main__':
    app.run(debug=True)
