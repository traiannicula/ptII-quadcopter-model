# ptII-quadcopter-model

### Full 6-DOF Quadcopter Model in Ptolemy II

---

## 🛰️ Abstract

This project implements a complete **6 Degrees of Freedom (6-DOF)** quadcopter model using **Ptolemy II**, an open-source modeling and simulation environment developed at UC Berkeley.  
The model captures the key aspects of quadcopter **kinematics, dynamics, and control**, and is complemented by a **browser-based 3D visualization** built with **Three.js**.  
Communication between Ptolemy II and the viewer is handled via a **Quarkus middleware**, which serves as a UDP listener, WebSocket endpoint, and lightweight web server.  

The goal is to provide an open, educational model of a quadcopter that demonstrates flight control principles while remaining fully configurable and easy to extend.

---

## ⚙️ Model Overview

The quadcopter model is structured in modular Ptolemy II blocks:
- **Dynamic Model** — simulates the physical behavior of the drone in 6 DOF:  
  translational (x, y, z) and rotational (φ, θ, ψ).  
- **PID Controllers** — maintain stability for roll, pitch, yaw, and altitude.  
- **Target Constants** — define reference values for position and orientation.  
- **UDP Output** — transmits simulation data to the visualization middleware.

Each simulation step computes the drone’s motion through coupled nonlinear differential equations.  

---

## 📉 Model Limitations

This model aims for clarity and educational value rather than high-fidelity aerodynamics.  
The following simplifications apply:

- **No wind or air turbulence**  
- **Rigid body assumption** (no structural flex or vibration effects)  
- **Symmetric mass distribution**  
- **Constant propeller thrust coefficients**  
- **Neglected gyroscopic coupling and blade flapping**  
- **Ideal sensors and actuators** (no delays or noise)  
- **Small-angle linearization** valid for moderate maneuvers

These assumptions make the model suitable for conceptual understanding and control design but not for precise flight dynamics analysis.

---

## 📐 Kinematic and Dynamic Parameters

| Symbol | Description | Typical Value |
|:-------|:-------------|:---------------|
| m | Drone mass | 1.0 kg |
| g | Gravitational acceleration | 9.81 m/s² |
| L | Arm length (center to rotor) | 0.25 m |
| k<sub>f</sub> | Thrust coefficient | 3.13×10⁻⁵ N·s² |
| k<sub>m</sub> | Drag (moment) coefficient | 7.5×10⁻⁷ N·m·s² |
| I<sub>x</sub>, I<sub>y</sub>, I<sub>z</sub> | Moments of inertia | 8.1×10⁻³, 8.1×10⁻³, 14.2×10⁻³ kg·m² |
| k<sub>d</sub> | Aerodynamic damping factor | 0.25 |
| ω<sub>i</sub> | Rotor angular speeds | [rad/s] |
| T<sub>total</sub> | Total thrust from all rotors | Σ(k<sub>f</sub>·ω<sub>i</sub>²) |

These parameters can be adjusted in the **Kinematic & Dynamic Constants** block within Ptolemy II.

---

## 🎯 Target Parameters

The drone’s target state is defined using the following constants:

| Parameter | Description |
|:-----------|:-------------|
| `x_ref` | Target position along X-axis (forward/backward) |
| `y_ref` | Target position along Y-axis (left/right) |
| `z_ref` | Target altitude |
| `psi_ref` | Target yaw angle (heading) |

These values can be dynamically modified during simulation to test the response and control behavior.

---

## 🌐 Visualization Architecture

The model communicates its state via UDP datagrams encoded as JSON.  
A **Quarkus middleware** receives and broadcasts these updates over **WebSocket** to a **Three.js** web client for real-time visualization.

