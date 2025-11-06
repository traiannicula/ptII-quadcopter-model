package org.sim.drone;

public record Message(
        double x,
        double y,       
        double z,               
        double phi,
        double theta,           
        double psi
) {}
