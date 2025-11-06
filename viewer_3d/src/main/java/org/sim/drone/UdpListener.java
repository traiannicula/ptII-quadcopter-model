package org.sim.drone;

import java.nio.charset.StandardCharsets;

import jakarta.enterprise.event.Observes;
import io.quarkus.runtime.StartupEvent;
import jakarta.annotation.PreDestroy;
import jakarta.inject.Inject;
import jakarta.inject.Singleton;

import org.jboss.logging.Logger;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.vertx.core.datagram.DatagramPacket;
import io.vertx.core.datagram.DatagramSocket;
import io.vertx.core.datagram.DatagramSocketOptions;
import io.vertx.core.Vertx;

@Singleton
public class UdpListener {
    private static final Logger LOG = Logger.getLogger(UdpListener.class);

    @Inject
    Vertx vertx;

    @Inject
    WSClient wsClient;

    @ConfigProperty(name = "udp.port", defaultValue = "4004")
    int udpPort;

    private DatagramSocket socket;

    // Observe Quarkus startup event to ensure this is started eagerly when the
    // application starts
    void onStart(@Observes StartupEvent ev) {
        DatagramSocketOptions options = new DatagramSocketOptions();
        socket = vertx.createDatagramSocket(options);

        socket.handler(this::handlePacket);

        socket.listen(udpPort, "0.0.0.0", ar -> {
            if (ar.succeeded()) {
                LOG.infof("UDP listener started on port %d", udpPort);
            } else {
                LOG.errorf(ar.cause(), "Failed to bind UDP port %d", udpPort);
            }
        });
    }

    private void handlePacket(DatagramPacket packet) {
        String message = packet.data().toString(StandardCharsets.UTF_8);
        // String host = packet.sender().host();
        // int port = packet.sender().port();
        // LOG.infof("Received UDP from %s:%d - %s", host, port, message);
        wsClient.send(message);
    }

    @PreDestroy
    void stop() {
        if (socket != null) {
            try {
                socket.close();
            } catch (Exception e) {
                LOG.debug("Error closing UDP socket", e);
            }
        }
    }
}
