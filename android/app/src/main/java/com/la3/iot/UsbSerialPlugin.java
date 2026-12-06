package com.la3.iot;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbManager;
import android.os.Build;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;

import com.hoho.android.usbserial.driver.UsbSerialDriver;
import com.hoho.android.usbserial.driver.UsbSerialPort;
import com.hoho.android.usbserial.driver.UsbSerialProber;

import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import android.util.Base64;
@CapacitorPlugin(name = "UsbSerial")
public class UsbSerialPlugin extends Plugin {

    private static final String ACTION_USB_PERMISSION =
        "com.la3.iot.USB_PERMISSION";

    private UsbManager usbManager;
    private UsbSerialPort serialPort;
    private UsbDeviceConnection usbConnection;
    private PluginCall permissionCall;
    private BroadcastReceiver permissionReceiver;
private ExecutorService readExecutor;
private final AtomicBoolean reading = new AtomicBoolean(false);
    @PluginMethod
    public void listDevices(PluginCall call) {
        usbManager = (UsbManager)
            getContext().getSystemService(Context.USB_SERVICE);

        JSArray result = new JSArray();

        List<UsbSerialDriver> drivers =
            UsbSerialProber.getDefaultProber()
                .findAllDrivers(usbManager);

        for (UsbSerialDriver driver : drivers) {
            UsbDevice device = driver.getDevice();

            JSObject item = new JSObject();
            item.put("deviceId", device.getDeviceId());
            item.put("vendorId", device.getVendorId());
            item.put("productId", device.getProductId());
            item.put("name", device.getProductName());

            result.put(item);
        }
JSObject response = new JSObject();
response.put("devices", result);
call.resolve(response);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (usbManager == null) {
            usbManager = (UsbManager)
                getContext().getSystemService(Context.USB_SERVICE);
        }

        int deviceId = call.getInt("deviceId", -1);
        UsbDevice selected = null;

        for (UsbSerialDriver driver :
                UsbSerialProber.getDefaultProber()
                    .findAllDrivers(usbManager)) {
            if (driver.getDevice().getDeviceId() == deviceId) {
                selected = driver.getDevice();
                break;
            }
        }

        if (selected == null) {
            call.reject("USB device not found");
            return;
        }

        if (usbManager.hasPermission(selected)) {
            JSObject result = new JSObject();
            result.put("granted", true);
            result.put("deviceId", deviceId);
            call.resolve(result);
            return;
        }

        permissionCall = call;

        Intent permissionIntentAction =
            new Intent(ACTION_USB_PERMISSION)
                .setPackage(getContext().getPackageName());

        PendingIntent permissionIntent = PendingIntent.getBroadcast(
            getContext(),
            deviceId,
            permissionIntentAction,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE
        );

        permissionReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                boolean granted = intent.getBooleanExtra(
                    UsbManager.EXTRA_PERMISSION_GRANTED, false
                );

                context.unregisterReceiver(this);
                permissionReceiver = null;

                JSObject result = new JSObject();
                result.put("granted", granted);
                result.put("deviceId", deviceId);

                if (granted) {
                    permissionCall.resolve(result);
                } else {
                    permissionCall.reject("USB permission denied");
                }

                permissionCall = null;
            }
        };

        IntentFilter filter = new IntentFilter(ACTION_USB_PERMISSION);

        if (Build.VERSION.SDK_INT >= 33) {
            getContext().registerReceiver(
                permissionReceiver,
                filter,
                Context.RECEIVER_NOT_EXPORTED
            );
        } else {
            getContext().registerReceiver(permissionReceiver, filter);
        }

        usbManager.requestPermission(selected, permissionIntent);
    }

    @PluginMethod
    public void connect(PluginCall call) {
        if (usbManager == null) {
            usbManager = (UsbManager)
                getContext().getSystemService(Context.USB_SERVICE);
        }

        int deviceId = call.getInt("deviceId", -1);
        int baudRate = call.getInt("baudRate", 115200);

        for (UsbSerialDriver driver :
                UsbSerialProber.getDefaultProber()
                    .findAllDrivers(usbManager)) {

            UsbDevice device = driver.getDevice();

            if (device.getDeviceId() != deviceId) {
                continue;
            }

            if (!usbManager.hasPermission(device)) {
                call.reject("USB permission not granted");
                return;
            }

            try {
                usbConnection = usbManager.openDevice(device);

                if (usbConnection == null) {
                    call.reject("Cannot open USB device");
                    return;
                }

                serialPort = driver.getPorts().get(0);
                serialPort.open(usbConnection);

                serialPort.setParameters(
                    baudRate,
                    UsbSerialPort.DATABITS_8,
                    UsbSerialPort.STOPBITS_1,
                    UsbSerialPort.PARITY_NONE
                );

                JSObject result = new JSObject();
                result.put("connected", true);
                result.put("deviceId", deviceId);
                call.resolve(result);
                return;

            } catch (Exception error) {
                call.reject(
                    "USB connection failed: " + error.getMessage()
                );
                return;
            }
        }

        call.reject("USB serial device not found");
    }
    @PluginMethod
    public void write(PluginCall call) {
        if (serialPort == null) {
            call.reject("USB serial not connected");
            return;
        }

        String data = call.getString("data");

        if (data == null) {
            call.reject("No data provided");
            return;
        }

        try {
            serialPort.write(
                data.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                1000
            );
            call.resolve();
        } catch (Exception error) {
            call.reject("USB write failed: " + error.getMessage());
        }
    }

    @PluginMethod
    public void startReading(PluginCall call) {
        if (serialPort == null) {
            call.reject("USB serial not connected");
            return;
        }

        if (reading.get()) {
            call.resolve();
            return;
        }

        reading.set(true);
        readExecutor = Executors.newSingleThreadExecutor();

        call.resolve();

        readExecutor.execute(() -> {
            byte[] buffer = new byte[512];

            while (reading.get()) {
                try {
                    int count = serialPort.read(buffer, 200);

                    if (count > 0) {
                        byte[] received = new byte[count];
                        System.arraycopy(buffer, 0, received, 0, count);

                        JSObject event = new JSObject();
                        event.put(
                            "data",
                            Base64.encodeToString(received, Base64.NO_WRAP)
                        );

                        notifyListeners("data", event);
                    }
                } catch (Exception error) {
                    JSObject event = new JSObject();
                    event.put("error", error.getMessage());
                    notifyListeners("usbError", event);
                    reading.set(false);
                }
            }
        });
    }

    @PluginMethod
    public void stopReading(PluginCall call) {
        reading.set(false);

        if (readExecutor != null) {
            readExecutor.shutdownNow();
            readExecutor = null;
        }

        call.resolve();
    }

}
