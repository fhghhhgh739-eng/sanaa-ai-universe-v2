package com.sanaa.antidrone

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import android.net.Uri
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class MainActivity : AppCompatActivity() {
    private lateinit var previewView: PreviewView
    private lateinit var status: TextView
    private lateinit var pendingLabel: TextView
    private lateinit var sampleCount: TextView
    private lateinit var cameraExecutor: ExecutorService
    private var imageCapture: ImageCapture? = null
    private var pendingPath: String? = null
    private val records = mutableListOf<JSONObject>()
    private val annotationFile by lazy { File(filesDir, "sanaa_dataset/annotations.json") }

    private val permission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) startCamera() else status.text = "CAMERA PERMISSION DENIED"
    }
    private val createZipDocument = registerForActivityResult(
        ActivityResultContracts.CreateDocument("application/zip")
    ) { uri: Uri? -> if (uri != null) writeDatasetZip(uri) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        previewView = findViewById(R.id.previewView)
        status = findViewById(R.id.modelStatus)
        pendingLabel = findViewById(R.id.pendingLabel)
        sampleCount = findViewById(R.id.sampleCount)
        cameraExecutor = Executors.newSingleThreadExecutor()
        loadSavedAnnotations()

        findViewById<Button>(R.id.captureButton).setOnClickListener { captureSample() }
        findViewById<Button>(R.id.droneButton).setOnClickListener { labelPending("drone") }
        findViewById<Button>(R.id.birdButton).setOnClickListener { labelPending("bird") }
        findViewById<Button>(R.id.aircraftButton).setOnClickListener { labelPending("aircraft") }
        findViewById<Button>(R.id.otherButton).setOnClickListener { labelPending("other") }
        findViewById<Button>(R.id.uncertainButton).setOnClickListener { labelPending("uncertain") }
        findViewById<Button>(R.id.exportButton).setOnClickListener { exportZip() }

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) startCamera()
        else permission.launch(Manifest.permission.CAMERA)
        updateCount()
    }

    private fun startCamera() {
        val future = ProcessCameraProvider.getInstance(this)
        future.addListener({
            val provider = future.get()
            val preview = Preview.Builder().build().also { it.setSurfaceProvider(previewView.surfaceProvider) }
            val capture = ImageCapture.Builder()
                .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
                .setJpegQuality(82)
                .build()
            imageCapture = capture
            try {
                provider.unbindAll()
                provider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, preview, capture)
                status.text = "CAMERA READY • NO DRONE MODEL INSTALLED"
            } catch (e: Exception) {
                status.text = "CAMERA ERROR: ${e.localizedMessage ?: "unknown"}"
            }
        }, ContextCompat.getMainExecutor(this))
    }

    private fun captureSample() {
        val capture = imageCapture ?: return toast("Camera is not ready.")
        val dir = File(filesDir, "sanaa_pending").apply { mkdirs() }
        val file = File(dir, "sample_${System.currentTimeMillis()}.jpg")
        val options = ImageCapture.OutputFileOptions.Builder(file).build()
        capture.takePicture(options, cameraExecutor, object : ImageCapture.OnImageSavedCallback {
            override fun onImageSaved(output: ImageCapture.OutputFileResults) {
                runOnUiThread {
                    pendingPath = file.absolutePath
                    pendingLabel.text = "Awaiting label: ${file.name}"
                    toast("Sample captured locally.")
                }
            }
            override fun onError(exception: ImageCaptureException) {
                runOnUiThread { toast("Capture failed: ${exception.message}") }
            }
        })
    }

    private fun labelPending(label: String) {
        val src = pendingPath?.let(::File) ?: return toast("Capture a sample first.")
        if (!src.exists()) return toast("Sample not found.")
        val images = File(filesDir, "sanaa_dataset/images").apply { mkdirs() }
        val dest = File(images, src.name)
        src.copyTo(dest, overwrite = true)
        records.add(JSONObject().apply {
            put("image", src.name)
            put("relative_path", "images/${src.name}")
            put("label", label)
            put("annotation_source", "manual_user_label")
            put("verified_ground_truth", false)
            put("timestamp_utc", SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).format(Date()))
        })
        try {
            persistAnnotations()
        } catch (e: Exception) {
            records.removeAt(records.lastIndex)
            return toast("Could not save annotation: ${e.localizedMessage ?: "storage error"}")
        }
        src.delete()
        pendingPath = null
        pendingLabel.text = "Saved label: $label"
        updateCount()
    }

    private fun loadSavedAnnotations() {
        try {
            if (!annotationFile.exists()) return
            val root = JSONObject(annotationFile.readText(Charsets.UTF_8))
            val saved = root.optJSONArray("samples") ?: JSONArray()
            records.clear()
            for (i in 0 until saved.length()) records.add(saved.getJSONObject(i))
        } catch (_: Exception) {
            toast("Saved annotations could not be read; existing image files were left untouched.")
        }
    }

    private fun persistAnnotations() {
        annotationFile.parentFile?.mkdirs()
        val root = JSONObject().apply {
            put("project", "SANAA AI V8")
            put("schema_version", 3)
            put("device_profile", "Infinix GT 30 Pro (X6873), Dimensity 8350 Ultimate; 12 GB physical RAM reported by device screen")
            put("important_note", "Human annotations are not independently verified ground truth.")
            put("samples", JSONArray(records))
        }
        annotationFile.writeText(root.toString(2), Charsets.UTF_8)
    }

    private fun updateCount() {
        sampleCount.text = "Saved annotations: ${records.size} • Persistent local storage • GT 30 Pro profile"
    }

    private fun exportZip() {
        if (records.isEmpty()) return toast("No labeled samples to export.")
        createZipDocument.launch("SANAA_dataset_${System.currentTimeMillis()}.zip")
    }

    private fun writeDatasetZip(uri: Uri) {
        try {
            val base = File(filesDir, "sanaa_dataset")
            val manifest = JSONObject().apply {
                put("project", "SANAA AI V8")
                put("schema_version", 3)
                put("device_profile", "Infinix GT 30 Pro (X6873), Dimensity 8350 Ultimate; 12 GB physical RAM reported by device screen")
                put("important_note", "User labels are annotations, not independently verified ground truth.")
                put("samples", JSONArray(records))
            }
            File(base, "annotations.json").writeText(manifest.toString(2), Charsets.UTF_8)
            val output = contentResolver.openOutputStream(uri)
                ?: return toast("Could not open the selected destination.")
            ZipOutputStream(output).use { zip ->
                base.walkTopDown().filter { it.isFile }.forEach { file ->
                    val rel = file.relativeTo(base).invariantSeparatorsPath
                    zip.putNextEntry(ZipEntry(rel))
                    file.inputStream().use { it.copyTo(zip) }
                    zip.closeEntry()
                }
            }
            toast("Dataset ZIP exported to your selected location.")
        } catch (e: Exception) {
            toast("Export failed: ${e.localizedMessage ?: "unknown"}")
        }
    }

    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_LONG).show()

    override fun onDestroy() {
        super.onDestroy()
        cameraExecutor.shutdown()
    }
}
