package org.sim.drone;

import java.util.concurrent.TimeUnit;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.Queue;

import io.vertx.core.Vertx;
import io.vertx.core.http.HttpClient;
import io.vertx.core.http.WebSocket;
import jakarta.inject.Inject;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import jakarta.enterprise.context.ApplicationScoped;

import org.jboss.logging.Logger;

@ApplicationScoped
public class WSClient {
    private static final Logger LOG = Logger.getLogger(WSClient.class);
    private static final String WS_PATH = "/chat/ptII";
    private static final String HOST = "localhost";
    private static final int PORT = 8080;

    private final Queue<String> messageQueue = new ConcurrentLinkedQueue<>();
    private volatile boolean isConnected = false;
    private HttpClient client;
    private WebSocket webSocket;

    @Inject
    Vertx vertx;

    private void drainMessageQueue() {
        String message;
        while (isConnected && (message = messageQueue.poll()) != null) {
            try {
                LOG.debugf("Sending queued message: %s", message);
                webSocket.writeFinalTextFrame(message);
            } catch (Exception e) {
                LOG.error("Failed to send queued message", e);
                messageQueue.offer(message);
                break;
            }
        }
    }

    @PostConstruct
    void init() {
        LOG.infof("Initializing WebSocket client for  ws://%s:%s/%s", HOST, PORT, WS_PATH);
        client = vertx.createHttpClient();
        connect();
    }

    @SuppressWarnings("deprecation")
    private void connect() {
        client.webSocket(PORT, HOST, WS_PATH, ar -> {
            if (ar.succeeded()) {
                webSocket = ar.result();
                isConnected = true;
                LOG.infof("WebSocket connected to ws://%s:%s/%s", HOST, PORT, WS_PATH);
                
                webSocket.textMessageHandler(message -> {
                    LOG.debugf("Received message: %s", message);
                });

                webSocket.closeHandler(v -> {
                    LOG.info("WebSocket disconnected, will try to reconnect in 5s");
                    isConnected = false;
                    webSocket = null;
                    vertx.setTimer(TimeUnit.SECONDS.toMillis(5), id -> connect());
                });

                vertx.runOnContext(v -> drainMessageQueue());
            } else {
                LOG.error("Failed to connect WebSocket", ar.cause());
                vertx.setTimer(TimeUnit.SECONDS.toMillis(5), id -> connect());
            }
        });
    }

    public void send(String jsonMessage) {
        if (!isConnected || webSocket == null) {
            LOG.info("Queueing message - WebSocket not connected yet");
            messageQueue.offer(jsonMessage);
            return;
        }
        try {
            LOG.debugf("Sending WS message: %s", jsonMessage);
            webSocket.writeFinalTextFrame(jsonMessage);
        } catch (Exception e) {
            LOG.error("Failed to send WebSocket message", e);
            messageQueue.offer(jsonMessage);
        }
    }

    @PreDestroy
    void cleanup() {
        if (webSocket != null) {
            webSocket.close();
        }
        if (client != null) {
            client.close();
        }
    }
}